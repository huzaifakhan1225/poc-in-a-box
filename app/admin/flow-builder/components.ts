export type ComponentType =
  // Basic Input
  | "text_input" | "textarea" | "email_input" | "phone_input" | "number_input" | "password_input"
  // Selection
  | "dropdown" | "multi_select" | "radio_buttons" | "checkboxes" | "toggle_switch"
  // File & Media
  | "file_upload" | "image_upload" | "document_upload"
  // Informational
  | "heading" | "paragraph" | "divider" | "info_card" | "alert_box"
  // Interactive
  | "stepper" | "progress_bar" | "accordion" | "tabs" | "expandable_section"
  // Verification
  | "otp_verification" | "email_verification" | "terms_checkbox" | "consent_section"
  // Layout
  | "two_column" | "section_wrapper" | "card_container" | "grid_layout"
  // Advanced Onboarding
  | "welcome_screen" | "profile_completion" | "kyc_section" | "address_collection"
  | "social_links" | "preferences_selection" | "role_selection" | "review_confirm" | "success_screen";

export interface FlowStep {
  id: string;
  type: ComponentType;
  label: string;
  settings: StepSettings;
}

export interface StepSettings {
  // Common
  label?: string;
  placeholder?: string;
  helperText?: string;
  required?: boolean;
  buttonText?: string;
  // Content
  content?: string;
  title?: string;
  subtitle?: string;
  // Options
  options?: (string | { value: string; label: string })[];
  // Validation
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  // Conditional visibility
  conditionalField?: string;
  conditionalValue?: string;
  // Layout
  columns?: number;
  // File
  accept?: string;
  maxSizeMb?: number;
  // Stepper
  steps?: string[];
  // Alert
  variant?: "info" | "warning" | "success" | "error";
  // Accordion / Tabs
  items?: string[];
}

export interface PaletteItem {
  type: ComponentType;
  label: string;
  icon: string;
  description: string;
}

export interface PaletteCategory {
  label: string;
  items: PaletteItem[];
}

export const PALETTE: PaletteCategory[] = [
  {
    label: "Basic Input",
    items: [
      { type: "text_input",     label: "Text Input",     icon: "Type",        description: "Single-line text field" },
      { type: "textarea",       label: "Text Area",      icon: "AlignLeft",   description: "Multi-line text area" },
      { type: "email_input",    label: "Email Input",    icon: "Mail",        description: "Email address field" },
      { type: "phone_input",    label: "Phone Input",    icon: "Phone",       description: "Phone number with country code" },
      { type: "number_input",   label: "Number Input",   icon: "Hash",        description: "Numeric value field" },
      { type: "password_input", label: "Password Input", icon: "Lock",        description: "Masked password field" },
    ],
  },
  {
    label: "Selection",
    items: [
      { type: "dropdown",     label: "Dropdown",     icon: "ChevronDown",   description: "Single-select dropdown" },
      { type: "multi_select", label: "Multi Select", icon: "ListChecks",    description: "Multi-select dropdown" },
      { type: "radio_buttons",label: "Radio Buttons",icon: "CircleDot",     description: "Single-choice radio group" },
      { type: "checkboxes",   label: "Checkboxes",   icon: "CheckSquare",   description: "Multiple checkbox group" },
      { type: "toggle_switch",label: "Toggle Switch",icon: "ToggleRight",   description: "On/Off toggle" },
    ],
  },
  {
    label: "File & Media",
    items: [
      { type: "file_upload",     label: "File Upload",     icon: "Upload",     description: "General file upload" },
      { type: "image_upload",    label: "Image Upload",    icon: "Image",      description: "Image file upload" },
      { type: "document_upload", label: "Document Upload", icon: "FileText",   description: "Document upload (PDF, DOCX)" },
    ],
  },
  {
    label: "Informational",
    items: [
      { type: "heading",   label: "Heading",    icon: "Heading",     description: "Section heading text" },
      { type: "paragraph", label: "Paragraph",  icon: "Text",        description: "Body text block" },
      { type: "divider",   label: "Divider",    icon: "Minus",       description: "Horizontal separator" },
      { type: "info_card", label: "Info Card",  icon: "Info",        description: "Highlighted info card" },
      { type: "alert_box", label: "Alert Box",  icon: "AlertTriangle", description: "Alert or notice box" },
    ],
  },
  {
    label: "Interactive",
    items: [
      { type: "stepper",           label: "Stepper",          icon: "Layers",      description: "Multi-step flow control" },
      { type: "progress_bar",      label: "Progress Bar",     icon: "BarChart2",   description: "Visual progress indicator" },
      { type: "accordion",         label: "Accordion",        icon: "ChevronsUpDown", description: "Collapsible content sections" },
      { type: "tabs",              label: "Tabs",             icon: "PanelTop",    description: "Tabbed content panels" },
      { type: "expandable_section",label: "Expandable",       icon: "Expand",      description: "Expandable content section" },
    ],
  },
  {
    label: "Verification",
    items: [
      { type: "otp_verification",  label: "OTP Verification",  icon: "KeyRound",    description: "One-time password field" },
      { type: "email_verification",label: "Email Verification",icon: "MailCheck",   description: "Email verification step" },
      { type: "terms_checkbox",    label: "Terms & Conditions",icon: "FileCheck",   description: "Terms acceptance checkbox" },
      { type: "consent_section",   label: "Consent Section",   icon: "ShieldCheck", description: "User consent form" },
    ],
  },
  {
    label: "Layout",
    items: [
      { type: "two_column",      label: "Two Columns",    icon: "Columns2",    description: "Side-by-side layout" },
      { type: "section_wrapper", label: "Section Wrapper",icon: "Square",      description: "Grouped section container" },
      { type: "card_container",  label: "Card Container", icon: "SquareDashedBottom", description: "Card-style container" },
      { type: "grid_layout",     label: "Grid Layout",    icon: "Grid2X2",     description: "CSS grid layout" },
    ],
  },
  {
    label: "Advanced Onboarding",
    items: [
      { type: "welcome_screen",       label: "Welcome Screen",       icon: "Sparkles",    description: "Onboarding welcome banner" },
      { type: "profile_completion",   label: "Profile Completion",   icon: "UserCheck",   description: "Profile fields section" },
      { type: "kyc_section",          label: "KYC / Identity",       icon: "BadgeCheck",  description: "Identity verification section" },
      { type: "address_collection",   label: "Address Collection",   icon: "MapPin",      description: "Full address form" },
      { type: "social_links",         label: "Social Links",         icon: "Share2",      description: "Social profile URLs" },
      { type: "preferences_selection",label: "Preferences",          icon: "SlidersHorizontal", description: "User preference choices" },
      { type: "role_selection",       label: "Role Selection",       icon: "Users",       description: "Role/permission picker" },
      { type: "review_confirm",       label: "Review & Confirm",     icon: "ClipboardCheck", description: "Summary review screen" },
      { type: "success_screen",       label: "Success Screen",       icon: "PartyPopper", description: "Completion confirmation" },
    ],
  },
];

export const DEFAULT_SETTINGS: Record<ComponentType, StepSettings> = {
  text_input:           { label: "Text Field", placeholder: "Enter text...", required: false },
  textarea:             { label: "Text Area", placeholder: "Enter details...", required: false },
  email_input:          { label: "Email Address", placeholder: "you@example.com", required: true },
  phone_input:          { label: "Phone Number", placeholder: "+1 555 000 0000", required: false },
  number_input:         { label: "Number", placeholder: "0", required: false, min: 0 },
  password_input:       { label: "Password", placeholder: "••••••••", required: true },
  dropdown:             { label: "Select an option", options: ["Option A", "Option B"], required: false },
  multi_select:         { label: "Select options", options: ["Option A", "Option B", "Option C"], required: false },
  radio_buttons:        { label: "Choose one", options: ["Option A", "Option B"], required: false },
  checkboxes:           { label: "Select all that apply", options: ["Option A", "Option B"], required: false },
  toggle_switch:        { label: "Enable feature", required: false },
  file_upload:          { label: "Upload File", accept: "*/*", maxSizeMb: 10 },
  image_upload:         { label: "Upload Image", accept: "image/*", maxSizeMb: 5 },
  document_upload:      { label: "Upload Document", accept: ".pdf,.doc,.docx", maxSizeMb: 20 },
  heading:              { content: "Section Heading" },
  paragraph:            { content: "Add descriptive text here." },
  divider:              {},
  info_card:            { title: "Info", content: "Important information goes here." },
  alert_box:            { content: "Notice: Read before proceeding.", variant: "info" },
  stepper:              { steps: ["Step 1", "Step 2", "Step 3"] },
  progress_bar:         { label: "Completion progress" },
  accordion:            { items: ["Section 1", "Section 2"] },
  tabs:                 { items: ["Tab 1", "Tab 2"] },
  expandable_section:   { title: "Details", content: "Expanded content here." },
  otp_verification:     { label: "Enter the 6-digit code sent to you", required: true },
  email_verification:   { title: "Verify Your Email", content: "Click the link sent to your email." },
  terms_checkbox:       { label: "I agree to the Terms & Conditions", required: true },
  consent_section:      { title: "Your Consent", content: "We need your consent to proceed." },
  two_column:           { columns: 2 },
  section_wrapper:      { title: "Section" },
  card_container:       { title: "Card" },
  grid_layout:          { columns: 3 },
  welcome_screen:       { title: "Welcome!", subtitle: "Let's get you set up.", content: "This will only take a few minutes.", buttonText: "Get Started" },
  profile_completion:   { title: "Complete Your Profile" },
  kyc_section:          { title: "Identity Verification", content: "Please provide a valid government-issued ID." },
  address_collection:   { title: "Your Address" },
  social_links:         { title: "Social Profiles" },
  preferences_selection:{ title: "Your Preferences", options: ["Option A", "Option B"] },
  role_selection:       { title: "Select Your Role", options: ["Manager", "Developer", "Designer"] },
  review_confirm:       { title: "Review Your Information", content: "Please confirm all details are correct." },
  success_screen:       { title: "You're all set!", content: "Your account has been created successfully.", buttonText: "Continue" },
};
