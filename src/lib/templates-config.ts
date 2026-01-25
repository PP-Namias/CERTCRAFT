// src/lib/templates-config.ts
/**
 * Pre-configured certificate templates with default text elements and styling
 */

import { CertificateTemplate } from "@/types/certificates";

export const TEMPLATE_CONFIGS: CertificateTemplate[] = [
  {
    id: "academic-gold",
    name: "Academic Gold",
    backgroundImage: "/certificates/template1.png?v=1",
    width: 800,
    height: 600,
    textElements: [
      {
        id: "title",
        text: "Certificate of Achievement",
        position: { x: 400, y: 150 },
        fontSize: 48,
        fontFamily: "Merriweather",
        color: "#1a1a1a",
        fontWeight: "bold",
        fontStyle: "normal",
        textAlign: "center",
        maxWidth: 800,
      },
      {
        id: "recipient-name",
        text: "{{name}}",
        position: { x: 400, y: 280 },
        fontSize: 56,
        fontFamily: "Merriweather",
        color: "#b8860b",
        fontWeight: "bold",
        fontStyle: "italic",
        textAlign: "center",
        maxWidth: 700,
      },
      {
        id: "description",
        text: "Has successfully completed the course and demonstrated excellence",
        position: { x: 400, y: 380 },
        fontSize: 20,
        fontFamily: "Arial",
        color: "#333333",
        fontWeight: "normal",
        fontStyle: "normal",
        textAlign: "center",
        maxWidth: 650,
      },
      {
        id: "date",
        text: "{{date}}",
        position: { x: 250, y: 520 },
        fontSize: 18,
        fontFamily: "Arial",
        color: "#666666",
        fontWeight: "normal",
        fontStyle: "normal",
        textAlign: "center",
        maxWidth: 200,
      },
    ],
    imageElements: [],
  },
  {
    id: "corporate-blue",
    name: "Corporate Blue",
    backgroundImage: "/certificates/template2.png?v=1",
    width: 800,
    height: 600,
    textElements: [
      {
        id: "title",
        text: "Certificate of Completion",
        position: { x: 400, y: 120 },
        fontSize: 44,
        fontFamily: "Arial",
        color: "#1e3a8a",
        fontWeight: "bold",
        fontStyle: "normal",
        textAlign: "center",
        maxWidth: 750,
      },
      {
        id: "recipient-name",
        text: "{{name}}",
        position: { x: 400, y: 250 },
        fontSize: 52,
        fontFamily: "Merriweather",
        color: "#1e40af",
        fontWeight: "bold",
        fontStyle: "normal",
        textAlign: "center",
        maxWidth: 650,
      },
      {
        id: "description",
        text: "For outstanding performance and dedication in {{title}}",
        position: { x: 400, y: 360 },
        fontSize: 22,
        fontFamily: "Arial",
        color: "#334155",
        fontWeight: "normal",
        fontStyle: "normal",
        textAlign: "center",
        maxWidth: 700,
      },
      {
        id: "organization",
        text: "CERTCRAFT Professional Development",
        position: { x: 400, y: 450 },
        fontSize: 18,
        fontFamily: "Arial",
        color: "#64748b",
        fontWeight: "normal",
        fontStyle: "italic",
        textAlign: "center",
        maxWidth: 600,
      },
      {
        id: "date",
        text: "Issued: {{date}}",
        position: { x: 400, y: 530 },
        fontSize: 16,
        fontFamily: "Arial",
        color: "#94a3b8",
        fontWeight: "normal",
        fontStyle: "normal",
        textAlign: "center",
        maxWidth: 250,
      },
    ],
    imageElements: [],
  },
  {
    id: "elegant-minimal",
    name: "Elegant Minimal",
    backgroundImage: "/certificates/template3.png?v=1",
    width: 800,
    height: 600,
    textElements: [
      {
        id: "title",
        text: "Certificate of Excellence",
        position: { x: 400, y: 180 },
        fontSize: 42,
        fontFamily: "Merriweather",
        color: "#2d2d2d",
        fontWeight: "bold",
        fontStyle: "normal",
        textAlign: "center",
        maxWidth: 700,
      },
      {
        id: "presented-to",
        text: "This certificate is presented to",
        position: { x: 400, y: 250 },
        fontSize: 18,
        fontFamily: "Arial",
        color: "#666666",
        fontWeight: "normal",
        fontStyle: "italic",
        textAlign: "center",
        maxWidth: 500,
      },
      {
        id: "recipient-name",
        text: "{{name}}",
        position: { x: 400, y: 310 },
        fontSize: 50,
        fontFamily: "Merriweather",
        color: "#1a1a1a",
        fontWeight: "bold",
        fontStyle: "italic",
        textAlign: "center",
        maxWidth: 650,
      },
      {
        id: "description",
        text: "In recognition of {{customField}}",
        position: { x: 400, y: 400 },
        fontSize: 20,
        fontFamily: "Arial",
        color: "#444444",
        fontWeight: "normal",
        fontStyle: "normal",
        textAlign: "center",
        maxWidth: 600,
      },
      {
        id: "date",
        text: "Date: {{date}}",
        position: { x: 200, y: 510 },
        fontSize: 16,
        fontFamily: "Arial",
        color: "#888888",
        fontWeight: "normal",
        fontStyle: "normal",
        textAlign: "left",
        maxWidth: 200,
      },
    ],
    imageElements: [],
  },
];

/**
 * Get template configuration by ID
 */
export function getTemplateConfig(templateId: string): CertificateTemplate | undefined {
  return TEMPLATE_CONFIGS.find((template) => template.id === templateId);
}

/**
 * Get all available templates
 */
export function getAllTemplates(): CertificateTemplate[] {
  return TEMPLATE_CONFIGS;
}

/**
 * Template categories for filtering
 */
export const TEMPLATE_CATEGORIES = {
  ACADEMIC: "Academic",
  CORPORATE: "Corporate",
  ACHIEVEMENT: "Achievement",
  TRAINING: "Training",
  PARTICIPATION: "Participation",
} as const;

export type TemplateCategory = typeof TEMPLATE_CATEGORIES[keyof typeof TEMPLATE_CATEGORIES];

/**
 * Template metadata with categories and descriptions
 */
export interface TemplateMetadata {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  preview: string;
  popular?: boolean;
}

export const TEMPLATE_METADATA: TemplateMetadata[] = [
  {
    id: "academic-gold",
    name: "Academic Gold",
    category: TEMPLATE_CATEGORIES.ACADEMIC,
    description: "Classic gold border design perfect for academic achievements and course completions",
    preview: "/certificates/template1.png",
    popular: true,
  },
  {
    id: "corporate-blue",
    name: "Corporate Blue",
    category: TEMPLATE_CATEGORIES.CORPORATE,
    description: "Professional blue theme ideal for corporate training and business certifications",
    preview: "/certificates/template2.png",
    popular: true,
  },
  {
    id: "elegant-minimal",
    name: "Elegant Minimal",
    category: TEMPLATE_CATEGORIES.ACHIEVEMENT,
    description: "Clean and modern design suitable for all types of recognition and awards",
    preview: "/certificates/template3.png",
    popular: true,
  },
];
