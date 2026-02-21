import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const KAFKA_SERVICE_URL = Deno.env.get("KAFKA_SERVICE_URL");
    if (!KAFKA_SERVICE_URL) {
      throw new Error("KAFKA_SERVICE_URL is not configured");
    }

    const body = await req.json();
    const event = {
      topic: "banking-transactions",
      timestamp: new Date().toISOString(),
      ...body,
    };

    // Log the event that would be sent to Kafka
    console.log("Kafka event:", JSON.stringify(event));

    // Note: Direct Kafka protocol connection from edge functions requires
    // a REST proxy (e.g., Karapace or Confluent REST Proxy) on the Aiven side.
    // For now, we log the event. If you have a Kafka REST proxy, uncomment below:
    
    // const response = await fetch(`https://${KAFKA_SERVICE_URL}/topics/banking-transactions`, {
    //   method: "POST",
    //   headers: { "Content-Type": "application/vnd.kafka.json.v2+json" },
    //   body: JSON.stringify({ records: [{ value: event }] }),
    // });

    return new Response(JSON.stringify({ success: true, event }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Kafka producer error:", message);
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
