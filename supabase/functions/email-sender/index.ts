import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface SendEmailRequest {
  campaignId: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { campaignId }: SendEmailRequest = await req.json();

    const { data: campaign, error: campaignError } = await supabase
      .from("campaigns")
      .select("*")
      .eq("id", campaignId)
      .single();

    if (campaignError || !campaign) {
      throw new Error("Campaign not found");
    }

    const { data: apiSettings, error: settingsError } = await supabase
      .from("api_settings")
      .select("*")
      .eq("user_id", campaign.user_id)
      .single();

    if (settingsError || !apiSettings) {
      throw new Error("API settings not found");
    }

    const processEmails = async () => {
      while (true) {
        const { data: currentCampaign } = await supabase
          .from("campaigns")
          .select("status")
          .eq("id", campaignId)
          .single();

        if (!currentCampaign || currentCampaign.status !== "active") {
          break;
        }

        const { data: pendingRecipients } = await supabase
          .from("email_recipients")
          .select("*")
          .eq("campaign_id", campaignId)
          .eq("status", "pending")
          .limit(campaign.rate_limit);

        if (!pendingRecipients || pendingRecipients.length === 0) {
          await supabase
            .from("campaigns")
            .update({
              status: "completed",
              completed_at: new Date().toISOString(),
            })
            .eq("id", campaignId);
          break;
        }

        for (const recipient of pendingRecipients) {
          try {
            await supabase
              .from("email_recipients")
              .update({ status: "sending" })
              .eq("id", recipient.id);

            const emailResult = await sendEmail(
              apiSettings,
              campaign,
              recipient.email
            );

            if (emailResult.success) {
              await supabase
                .from("email_recipients")
                .update({
                  status: "sent",
                  sent_at: new Date().toISOString(),
                })
                .eq("id", recipient.id);

              await supabase.from("email_logs").insert({
                campaign_id: campaignId,
                recipient_email: recipient.email,
                status: "sent",
                api_response: emailResult.response || { success: true },
              });

              await supabase.rpc("increment_sent_count", {
                campaign_id: campaignId,
              });
            } else {
              throw new Error(emailResult.error || "Email sending failed");
            }
          } catch (error: any) {
            await supabase
              .from("email_recipients")
              .update({
                status: "failed",
                error_message: error.message,
              })
              .eq("id", recipient.id);

            await supabase.from("email_logs").insert({
              campaign_id: campaignId,
              recipient_email: recipient.email,
              status: "failed",
              api_response: { error: error.message },
            });

            await supabase.rpc("increment_failed_count", {
              campaign_id: campaignId,
            });
          }
        }

        await new Promise((resolve) => setTimeout(resolve, 60000));
      }
    };

    processEmails();

    return new Response(
      JSON.stringify({ success: true, message: "Email sending started" }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});

async function sendEmail(
  apiSettings: any,
  campaign: any,
  recipientEmail: string
): Promise<{ success: boolean; response?: any; error?: string }> {
  try {
    const now = new Date();
    const timestamp = now.toISOString().split('.')[0] + 'Z';
    const nonce = Math.random().toString(36).substring(2, 15);

    console.log("Generated timestamp:", timestamp);

    const params: any = {
      AccessKeyId: apiSettings.access_key_id,
      Action: "SingleSendMail",
      AccountName: campaign.sender_email,
      ReplyToAddress: "false",
      AddressType: "1",
      ToAddress: recipientEmail,
      FromAlias: campaign.sender_name,
      Subject: campaign.subject,
      HtmlBody: campaign.html_content,
      Format: "JSON",
      Version: "2015-11-23",
      SignatureMethod: "HMAC-SHA1",
      SignatureVersion: "1.0",
      SignatureNonce: nonce,
      Timestamp: timestamp,
      RegionId: apiSettings.region,
    };

    const percentEncode = (str: string): string => {
      return encodeURIComponent(str)
        .replace(/!/g, '%21')
        .replace(/'/g, '%27')
        .replace(/\(/g, '%28')
        .replace(/\)/g, '%29')
        .replace(/\*/g, '%2A');
    };

    const sortedKeys = Object.keys(params).sort();
    const canonicalizedQueryString = sortedKeys
      .map((key) => `${percentEncode(key)}=${percentEncode(String(params[key]))}`)
      .join("&");

    const stringToSign = `POST&${percentEncode("/")}&${percentEncode(
      canonicalizedQueryString
    )}`;

    console.log("String to sign:", stringToSign.substring(0, 200));

    const signature = await signString(
      stringToSign,
      apiSettings.access_key_secret + "&"
    );
    params.Signature = signature;

    const formData = new URLSearchParams(params);

    const response = await fetch(
      `https://${apiSettings.api_endpoint}/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
      }
    );

    const result = await response.json();

    console.log("API Response:", result);

    if (response.ok && !result.Code) {
      return { success: true, response: result };
    } else {
      return {
        success: false,
        error: result.Message || result.Code || "Unknown error",
        response: result
      };
    }
  } catch (error: any) {
    console.error("Email sending error:", error);
    return { success: false, error: error.message };
  }
}

async function signString(str: string, key: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(key);
  const data = encoder.encode(str);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign("HMAC", cryptoKey, data);
  const base64Signature = btoa(
    String.fromCharCode(...new Uint8Array(signature))
  );

  return base64Signature;
}
