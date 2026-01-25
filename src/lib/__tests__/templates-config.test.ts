import { getTemplateConfig, getAllTemplates, TEMPLATE_METADATA, TEMPLATE_CATEGORIES } from "@/lib/templates-config";

describe("templates-config", () => {
  it("returns a template by id", () => {
    const tpl = getTemplateConfig("academic-gold");
    expect(tpl).toBeDefined();
    expect(tpl?.id).toBe("academic-gold");
  });

  it("returns all templates", () => {
    const all = getAllTemplates();
    expect(Array.isArray(all)).toBe(true);
    expect(all.length).toBeGreaterThan(0);
  });

  it("exports metadata and categories", () => {
    expect(Array.isArray(TEMPLATE_METADATA)).toBe(true);
    expect(TEMPLATE_METADATA.length).toBeGreaterThan(0);
    expect(TEMPLATE_CATEGORIES.ACADEMIC).toBeDefined();
    expect(TEMPLATE_CATEGORIES.CORPORATE).toBeDefined();
  });
});