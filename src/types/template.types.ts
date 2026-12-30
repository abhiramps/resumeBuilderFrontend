import { BuiltinTemplateType, LayoutSettings, TemplateType } from "./resume.types";

export type TemplateEngineType = "builtin" | "schema";

export interface TemplateBlueprint {
  layout: {
    type: "single-column" | "two-column-left" | "two-column-right";
    sidebarWidth?: string;
    sidebarSections?: string[];
    maxWidth: number;
    sectionSpacing: number;
  };
  header: {
    style: "classic" | "modern-banner" | "minimal" | "split";
    alignment: "left" | "center" | "right";
    showBottomBorder: boolean;
    borderThickness?: number;
    backgroundColor?: string;
    nameTransform: "uppercase" | "none" | "capitalize";
    contactSeparator: "dot" | "pipe" | "gap" | "icons";
  };
  typography: {
    fontFamily: string;
    nameSize: number;
    titleSize: number;
    sectionHeaderSize: number;
    bodySize: number;
    lineHeight: number;
  };
  colors: {
    primary: string;
    secondary: string;
    text: string;
    muted: string;
    background: string;
    sidebarBg?: string;
  };
  sections: {
    headerTransform: "uppercase" | "capitalize" | "none";
    headerDecoration: "border-bottom" | "left-accent" | "background-pill" | "none";
    bulletStyle: "disc" | "hyphen" | "square" | "none";
    dateAlignment: "right" | "inline";
    skillsDisplay: "categorized" | "inline" | "grid" | "pills";
  };
}

export interface ApiResumeTemplate {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  engineType: TemplateEngineType;
  config: TemplateBlueprint;
  defaultLayout: Partial<LayoutSettings>;
  previewUrl?: string | null;
  atsScore: number;
  bestFor: string;
  features: string[];
  requiredTier: string;
  isActive: boolean;
  isDefault: boolean;
  sortOrder: number;
  version: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface RegionalPriceEntry {
  monthly: number;
  yearly: number;
}

export interface PublicSubscriptionPlan {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  regionalPricing?: Record<string, RegionalPriceEntry>;
  features: string[];
  limits: Record<string, unknown>;
  sortOrder: number;
}

export interface PublicBillingConfig {
  enabled: boolean;
  mode: "test" | "live";
  defaultProvider: "stripe" | "razorpay";
  defaultCurrency: string;
  trialDays: number;
  allowPlanSwitch: boolean;
  gateways: {
    stripe: { enabled: boolean; available: boolean };
    razorpay: { enabled: boolean; available: boolean; keyId?: string };
  };
}

export interface PublicConfig {
  settings: Record<string, unknown>;
  billing?: PublicBillingConfig;
  plans: PublicSubscriptionPlan[];
}

// Template-specific styling configurations
export interface TemplateConfig {
  id: TemplateType;
  name: string;
  description: string;
  preview: string; // Base64 or URL to preview image
  styles: {
    header: {
      nameSize: number;
      titleSize: number;
      contactSize: number;
      alignment: "left" | "center" | "right";
    };
    sections: {
      headerStyle: "uppercase" | "title-case" | "lowercase";
      headerSize: number;
      headerDecoration: "border-bottom" | "background" | "none";
      spacing: number;
    };
    layout: {
      maxWidth: number;
      columns: 1 | 2;
      columnGap?: number;
    };
    colors: {
      primary: string;
      secondary: string;
      text: string;
      background: string;
    };
  };
}

// Template configurations (legacy built-in fallback)
export const TEMPLATE_CONFIGS: Record<BuiltinTemplateType, TemplateConfig> = {
  classic: {
    id: "classic",
    name: "Classic",
    description: "Traditional chronological format with clean typography",
    preview: "",
    styles: {
      header: {
        nameSize: 24,
        titleSize: 14,
        contactSize: 10,
        alignment: "left",
      },
      sections: {
        headerStyle: "uppercase",
        headerSize: 12,
        headerDecoration: "border-bottom",
        spacing: 16,
      },
      layout: {
        maxWidth: 800,
        columns: 1,
      },
      colors: {
        primary: "#2c3e50",
        secondary: "#555",
        text: "#333",
        background: "#ffffff",
      },
    },
  },
  modern: {
    id: "modern",
    name: "Modern",
    description: "Clean, contemporary design with subtle accents",
    preview: "",
    styles: {
      header: {
        nameSize: 26,
        titleSize: 16,
        contactSize: 11,
        alignment: "center",
      },
      sections: {
        headerStyle: "title-case",
        headerSize: 14,
        headerDecoration: "background",
        spacing: 20,
      },
      layout: {
        maxWidth: 850,
        columns: 1,
      },
      colors: {
        primary: "#2563eb",
        secondary: "#64748b",
        text: "#1e293b",
        background: "#ffffff",
      },
    },
  },
  minimal: {
    id: "minimal",
    name: "Minimal",
    description: "Ultra-clean, space-efficient design",
    preview: "",
    styles: {
      header: {
        nameSize: 22,
        titleSize: 12,
        contactSize: 9,
        alignment: "left",
      },
      sections: {
        headerStyle: "uppercase",
        headerSize: 10,
        headerDecoration: "none",
        spacing: 12,
      },
      layout: {
        maxWidth: 750,
        columns: 1,
      },
      colors: {
        primary: "#000000",
        secondary: "#666666",
        text: "#333333",
        background: "#ffffff",
      },
    },
  },
  professional: {
    id: "professional",
    name: "Professional",
    description:
      "Professional template based on successful backend engineer resume",
    preview: "",
    styles: {
      header: {
        nameSize: 22,
        titleSize: 12,
        contactSize: 9,
        alignment: "center",
      },
      sections: {
        headerStyle: "uppercase",
        headerSize: 12,
        headerDecoration: "border-bottom",
        spacing: 18,
      },
      layout: {
        maxWidth: 800,
        columns: 1,
      },
      colors: {
        primary: "#2c3e50",
        secondary: "#555",
        text: "#333",
        background: "#ffffff",
      },
    },
  },
  academic: {
    id: "academic",
    name: "Academic",
    description: "LaTeX-inspired academic resume for research and FAANG positions",
    preview: "",
    styles: {
      header: {
        nameSize: 20,
        titleSize: 11,
        contactSize: 10,
        alignment: "center",
      },
      sections: {
        headerStyle: "uppercase",
        headerSize: 11,
        headerDecoration: "none",
        spacing: 16,
      },
      layout: {
        maxWidth: 800,
        columns: 1,
      },
      colors: {
        primary: "#000000",
        secondary: "#333333",
        text: "#000000",
        background: "#ffffff",
      },
    },
  },
  "professional-sample-1": {
    id: "professional-sample-1",
    name: "Technical",
    description:
      "ATS-optimized technical template with standard bullet points and enhanced certification details.",
    preview: "",
    styles: {
      header: {
        nameSize: 22,
        titleSize: 12,
        contactSize: 9,
        alignment: "center",
      },
      sections: {
        headerStyle: "uppercase",
        headerSize: 12,
        headerDecoration: "border-bottom",
        spacing: 18,
      },
      layout: {
        maxWidth: 800,
        columns: 1,
      },
      colors: {
        primary: "#2c3e50",
        secondary: "#555",
        text: "#333",
        background: "#ffffff",
      },
    },
  },
};

// Template utility functions
export const getTemplateConfig = (templateId: TemplateType): TemplateConfig => {
  return (
    TEMPLATE_CONFIGS[templateId as BuiltinTemplateType] ||
    TEMPLATE_CONFIGS.professional
  );
};

export const getAllTemplates = (): TemplateConfig[] => {
  return Object.values(TEMPLATE_CONFIGS);
};

export const FALLBACK_API_TEMPLATES: ApiResumeTemplate[] = [
  {
    id: "builtin-professional",
    slug: "professional",
    name: "Professional",
    description: "Professional template based on successful backend engineer resume",
    category: "professional",
    engineType: "builtin",
    atsScore: 95,
    bestFor: "Backend engineers, technical roles, professional presentation",
    features: ["Centered header", "Category skills", "Professional colors", "Single-page optimized"],
    requiredTier: "free",
    isActive: true,
    isDefault: true,
    sortOrder: 1,
    version: 1,
    defaultLayout: {
      fontFamily: "Arial, Helvetica, sans-serif",
      fontSize: { name: 22, title: 12, sectionHeader: 12, body: 10 },
      lineHeight: 1.35,
      sectionSpacing: 18,
      colors: { primary: "#2c3e50", secondary: "#555555", text: "#333333" },
    },
    config: {
      layout: { type: "single-column", maxWidth: 800, sectionSpacing: 18 },
      header: { style: "classic", alignment: "center", showBottomBorder: true, borderThickness: 2, nameTransform: "uppercase", contactSeparator: "pipe" },
      typography: { fontFamily: "Arial, Helvetica, sans-serif", nameSize: 22, titleSize: 12, sectionHeaderSize: 12, bodySize: 10, lineHeight: 1.35 },
      colors: { primary: "#2c3e50", secondary: "#555555", text: "#333333", muted: "#666666", background: "#ffffff" },
      sections: { headerTransform: "uppercase", headerDecoration: "border-bottom", bulletStyle: "disc", dateAlignment: "right", skillsDisplay: "categorized" },
    },
  },
  {
    id: "builtin-classic",
    slug: "classic",
    name: "Classic",
    description: "Traditional chronological format with clean typography",
    category: "professional",
    engineType: "builtin",
    atsScore: 95,
    bestFor: "Traditional industries, conservative companies, senior roles",
    features: ["Times New Roman font", "Centered header", "Traditional bullets", "Single column"],
    requiredTier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 2,
    version: 1,
    defaultLayout: {
      fontFamily: "Times New Roman, serif",
      fontSize: { name: 24, title: 14, sectionHeader: 12, body: 10 },
      lineHeight: 1.35,
      sectionSpacing: 16,
      colors: { primary: "#2c3e50", secondary: "#555555", text: "#333333" },
    },
    config: {
      layout: { type: "single-column", maxWidth: 800, sectionSpacing: 16 },
      header: { style: "classic", alignment: "center", showBottomBorder: true, borderThickness: 2, nameTransform: "uppercase", contactSeparator: "gap" },
      typography: { fontFamily: "Times New Roman, serif", nameSize: 24, titleSize: 14, sectionHeaderSize: 12, bodySize: 10, lineHeight: 1.35 },
      colors: { primary: "#2c3e50", secondary: "#555555", text: "#333333", muted: "#666666", background: "#ffffff" },
      sections: { headerTransform: "uppercase", headerDecoration: "border-bottom", bulletStyle: "disc", dateAlignment: "right", skillsDisplay: "inline" },
    },
  },
  {
    id: "builtin-modern",
    slug: "modern",
    name: "Modern",
    description: "Clean, contemporary design with visual accents",
    category: "modern",
    engineType: "builtin",
    atsScore: 92,
    bestFor: "Tech companies, startups, creative roles, modern industries",
    features: ["Sans-serif font", "Accent colors", "Grid skills layout", "Contemporary style"],
    requiredTier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 3,
    version: 1,
    defaultLayout: {
      fontFamily: "Inter, Arial, sans-serif",
      fontSize: { name: 26, title: 16, sectionHeader: 14, body: 10 },
      lineHeight: 1.4,
      sectionSpacing: 20,
      colors: { primary: "#2563eb", secondary: "#64748b", text: "#1e293b" },
    },
    config: {
      layout: { type: "single-column", maxWidth: 850, sectionSpacing: 20 },
      header: { style: "modern-banner", alignment: "center", showBottomBorder: false, nameTransform: "none", contactSeparator: "dot" },
      typography: { fontFamily: "Inter, Arial, sans-serif", nameSize: 26, titleSize: 16, sectionHeaderSize: 14, bodySize: 10, lineHeight: 1.4 },
      colors: { primary: "#2563eb", secondary: "#64748b", text: "#1e293b", muted: "#64748b", background: "#ffffff" },
      sections: { headerTransform: "capitalize", headerDecoration: "background-pill", bulletStyle: "disc", dateAlignment: "right", skillsDisplay: "grid" },
    },
  },
  {
    id: "builtin-minimal",
    slug: "minimal",
    name: "Minimal",
    description: "Ultra-clean, space-efficient design",
    category: "minimal",
    engineType: "builtin",
    atsScore: 100,
    bestFor: "Experienced candidates, single-page resumes, maximum content",
    features: ["Maximum density", "Black & white", "Minimal spacing", "Space-optimized"],
    requiredTier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 4,
    version: 1,
    defaultLayout: {
      fontFamily: "Calibri, Arial, sans-serif",
      fontSize: { name: 22, title: 12, sectionHeader: 10, body: 9.5 },
      lineHeight: 1.25,
      sectionSpacing: 12,
      colors: { primary: "#000000", secondary: "#666666", text: "#333333" },
    },
    config: {
      layout: { type: "single-column", maxWidth: 750, sectionSpacing: 12 },
      header: { style: "minimal", alignment: "left", showBottomBorder: false, nameTransform: "none", contactSeparator: "pipe" },
      typography: { fontFamily: "Calibri, Arial, sans-serif", nameSize: 22, titleSize: 12, sectionHeaderSize: 10, bodySize: 9.5, lineHeight: 1.25 },
      colors: { primary: "#000000", secondary: "#666666", text: "#333333", muted: "#666666", background: "#ffffff" },
      sections: { headerTransform: "uppercase", headerDecoration: "none", bulletStyle: "hyphen", dateAlignment: "right", skillsDisplay: "inline" },
    },
  },
  {
    id: "builtin-academic",
    slug: "academic",
    name: "Academic",
    description: "LaTeX-inspired academic resume for research and FAANG positions",
    category: "academic",
    engineType: "builtin",
    atsScore: 98,
    bestFor: "Academic positions, research roles, FAANG applications, graduate students",
    features: ["LaTeX-style layout", "Serif typography", "Centered header", "Traditional formatting"],
    requiredTier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 5,
    version: 1,
    defaultLayout: {
      fontFamily: "Georgia, Times New Roman, serif",
      fontSize: { name: 20, title: 11, sectionHeader: 11, body: 10 },
      lineHeight: 1.3,
      sectionSpacing: 16,
      colors: { primary: "#000000", secondary: "#333333", text: "#000000" },
    },
    config: {
      layout: { type: "single-column", maxWidth: 800, sectionSpacing: 16 },
      header: { style: "classic", alignment: "center", showBottomBorder: false, nameTransform: "none", contactSeparator: "pipe" },
      typography: { fontFamily: "Georgia, Times New Roman, serif", nameSize: 20, titleSize: 11, sectionHeaderSize: 11, bodySize: 10, lineHeight: 1.3 },
      colors: { primary: "#000000", secondary: "#333333", text: "#000000", muted: "#444444", background: "#ffffff" },
      sections: { headerTransform: "uppercase", headerDecoration: "border-bottom", bulletStyle: "disc", dateAlignment: "right", skillsDisplay: "categorized" },
    },
  },
  {
    id: "builtin-professional-sample-1",
    slug: "professional-sample-1",
    name: "Technical",
    description: "ATS-optimized technical template with standard bullets",
    category: "professional",
    engineType: "builtin",
    atsScore: 100,
    bestFor: "Backend engineers, technical roles, ATS-heavy applications",
    features: ["Standard hyphens", "Enhanced Cert IDs", "Centered header", "Maximum ATS parsing"],
    requiredTier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 6,
    version: 1,
    defaultLayout: {
      fontFamily: "Arial, Helvetica, sans-serif",
      fontSize: { name: 22, title: 12, sectionHeader: 12, body: 10 },
      lineHeight: 1.35,
      sectionSpacing: 18,
      colors: { primary: "#2c3e50", secondary: "#555555", text: "#333333" },
    },
    config: {
      layout: { type: "single-column", maxWidth: 800, sectionSpacing: 18 },
      header: { style: "classic", alignment: "center", showBottomBorder: true, borderThickness: 1, nameTransform: "uppercase", contactSeparator: "pipe" },
      typography: { fontFamily: "Arial, Helvetica, sans-serif", nameSize: 22, titleSize: 12, sectionHeaderSize: 12, bodySize: 10, lineHeight: 1.35 },
      colors: { primary: "#2c3e50", secondary: "#555555", text: "#333333", muted: "#666666", background: "#ffffff" },
      sections: { headerTransform: "uppercase", headerDecoration: "border-bottom", bulletStyle: "hyphen", dateAlignment: "right", skillsDisplay: "categorized" },
    },
  },
];

// Template-specific component props
export interface TemplateProps {
  resume: any; // Will be typed as Resume when imported
  className?: string;
}

// Template component type
export type TemplateComponent = React.ComponentType<TemplateProps>;
