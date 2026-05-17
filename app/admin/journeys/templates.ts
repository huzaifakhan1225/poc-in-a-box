import { FlowStep } from "../flow-builder/components";

export type TemplateId = "amplitude" | "canva" | "blank";

export interface JourneyTemplate {
  id: TemplateId;
  name: string;
  description: string;
  stepCount: number;
  steps: FlowStep[];
}

const SOC_STEPS: FlowStep[] = [
  {
    id: "soc-1",
    type: "welcome_screen",
    label: "Welcome Screen",
    settings: {
      title: "Let's personalize your Security Operations Center",
      subtitle: "We'll generate a realistic security environment tailored to your organization.",
      buttonText: "Get Started",
    },
  },
  {
    id: "soc-2",
    type: "role_selection",
    label: "Industry",
    settings: {
      label: "What is your industry?",
      required: true,
      options: ["Banking", "Healthcare", "Government", "Retail", "Technology"],
    },
  },
  {
    id: "soc-3",
    type: "role_selection",
    label: "Organization Size",
    settings: {
      label: "What is your organization size?",
      required: true,
      options: ["1–100", "100–500", "500–5000", "Enterprise"],
    },
  },
  {
    id: "soc-4",
    type: "dropdown",
    label: "Title",
    settings: {
      label: "What is your title?",
      required: true,
      options: ["CEO", "CTO", "Founder", "Co-Founder", "Information Security Manager", "IT Security Manager", "Cybersecurity Manager", "CISO"],
    },
  },
  {
    id: "soc-5",
    type: "preferences_selection",
    label: "Main Goal",
    settings: {
      label: "What is your main goal?",
      required: true,
      options: ["NCA / SAMA Readiness", "Threat Detection", "Reduce False Positives", "SOC Visibility", "Vulnerability Management"],
    },
  },
  {
    id: "soc-6",
    type: "success_screen",
    label: "Success Screen",
    settings: {
      title: "Your Security Operations Center is ready!",
      subtitle: "We're generating a realistic environment tailored to your organization.",
      buttonText: "Generate My Environment",
    },
  },
];

const AMPLITUDE_STEPS = SOC_STEPS;
const CANVA_STEPS = SOC_STEPS;

const BLANK_STEPS: FlowStep[] = [
  {
    id: "blank-1",
    type: "welcome_screen",
    label: "Welcome Screen",
    settings: {
      title: "Welcome",
      subtitle: "Your onboarding journey starts here",
      buttonText: "Get Started",
    },
  },
];

export const JOURNEY_TEMPLATES: Record<TemplateId, JourneyTemplate> = {
  amplitude: {
    id: "amplitude",
    name: "N Experience",
    description: "A 5-stage Amplitude-style guided flow: Customize Environment → Connect Assets → Analyze Logs → Incident Response → SOC Dashboard.",
    stepCount: 5,
    steps: AMPLITUDE_STEPS,
  },
  canva: {
    id: "canva",
    name: "Focused Experience",
    description: "A minimal, clean single-column flow for security environment personalization. Fast and focused.",
    stepCount: 6,
    steps: CANVA_STEPS,
  },
  blank: {
    id: "blank",
    name: "Blank",
    description: "Start from scratch with a single welcome screen. Build your own custom journey.",
    stepCount: 1,
    steps: BLANK_STEPS,
  },
};
