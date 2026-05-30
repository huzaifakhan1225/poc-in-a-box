const { createClient } = require("@supabase/supabase-js");
const url = "https://wwhxtzktislpnhpysxai.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind3aHh0emt0aXNscG5ocHlzeGFpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Nzc5ODgyNiwiZXhwIjoyMDkzMzc0ODI2fQ.o9MjrOSe3SWqxrWlEZboUif7OwDFWynX6bNwT46U1xM";
const supabase = createClient(url, key);

async function main() {
  const { data: questions, error } = await supabase
    .from("onboarding_questions")
    .select(`
      id, question, subtitle, display_order, enabled,
      onboarding_options ( id, value, label )
    `);
  if (error) {
    console.error("Error fetching questions:", error);
    return;
  }
  console.log("ONBOARDING QUESTIONS:");
  console.log(JSON.stringify(questions, null, 2));

  const { data: flows, error: flowError } = await supabase
    .from("onboarding_flows")
    .select("id, name, steps, template_type, status, is_deleted");
  if (flowError) {
    console.error("Error fetching flows:", flowError);
    return;
  }
  console.log("\nONBOARDING FLOWS:");
  console.log(JSON.stringify(flows, null, 2));
}

main().catch(console.error);
