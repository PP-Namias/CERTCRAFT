import { GET } from "../list/route";
import { POST } from "../upload/route";
import { DELETE } from "../delete/route";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";

const certificatesDir = path.join(process.cwd(), "public", "certificates");

describe("Templates API routes", () => {
  beforeEach(() => {
    // Ensure certificates dir exists and is clean
    if (!fs.existsSync(certificatesDir)) {
      fs.mkdirSync(certificatesDir, { recursive: true });
    }
    // Remove any template*.png files
    const files = fs.readdirSync(certificatesDir).filter((f) => f.match(/^template\d+\.png$/));
    for (const f of files) fs.unlinkSync(path.join(certificatesDir, f));
  });

  afterAll(() => {
    // Clean up any created files
    if (fs.existsSync(certificatesDir)) {
      const files = fs.readdirSync(certificatesDir).filter((f) => f.match(/^template\d+\.png$/));
      for (const f of files) fs.unlinkSync(path.join(certificatesDir, f));
    }
  });

  it("GET /api/templates/list returns templates and metadata", async () => {
    const response = await GET();
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.templates).toBeDefined();
    expect(data.data.metadata).toBeDefined();
  });

  it("POST /api/templates/upload validates missing file", async () => {
    const req = { formData: async () => ({ get: (_: string) => null }) } as unknown as NextRequest;
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toContain("No file provided");
  });

  it("POST /api/templates/upload validates file type", async () => {
    const fakeFile = { type: "text/plain", arrayBuffer: async () => new ArrayBuffer(1) } as unknown as File;
    const req = { formData: async () => ({ get: (_: string) => fakeFile }) } as unknown as NextRequest;
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toContain("File must be an image");
  });

  it("POST /api/templates/upload saves image and returns filename", async () => {
    const fakeFile = { type: "image/png", arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer } as unknown as File;
    const req = { formData: async () => ({ get: (_: string) => fakeFile }) } as unknown as NextRequest;
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.filename).toMatch(/^template\d+\.png$/);
    // file should exist
    const filepath = path.join(certificatesDir, data.filename);
    expect(fs.existsSync(filepath)).toBe(true);
  });

  it("POST returns error when max templates reached", async () => {
    // Create 20 template files
    for (let i = 1; i <= 20; i++) {
      fs.writeFileSync(path.join(certificatesDir, `template${i}.png`), "x");
    }
    const fakeFile = { type: "image/png", arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer } as unknown as File;
    const req = { formData: async () => ({ get: (_: string) => fakeFile }) } as unknown as NextRequest;
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toContain("Maximum number of templates");
  });

  it("DELETE /api/templates/delete validates filename", async () => {
    const req = new NextRequest("http://localhost/api/templates/delete");
    const res = await DELETE(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toContain("Filename is required");

    const badReq = new NextRequest("http://localhost/api/templates/delete?filename=bad.txt");
    const badRes = await DELETE(badReq);
    const badData = await badRes.json();
    expect(badRes.status).toBe(400);
    expect(badData.error).toContain("Invalid filename format");
  });

  it("DELETE /api/templates/delete handles missing file and deletion", async () => {
    // Missing file
    const reqNotFound = new NextRequest("http://localhost/api/templates/delete?filename=template999.png");
    const resNotFound = await DELETE(reqNotFound);
    const dataNotFound = await resNotFound.json();
    expect(resNotFound.status).toBe(404);

    // Create a file to delete
    const filename = "template1.png";
    const filepath = path.join(certificatesDir, filename);
    fs.writeFileSync(filepath, "x");

    const req = new NextRequest(`http://localhost/api/templates/delete?filename=${filename}`);
    const res = await DELETE(req);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(fs.existsSync(filepath)).toBe(false);
  });
});