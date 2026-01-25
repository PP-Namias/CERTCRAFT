describe("firebase init", () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    delete (global as any).window;
  });

  it("exports firebase mocks from setup", () => {
    const mod = require("@/lib/firebase");
    // jest.setup mocks this module; ensure the mocked auth from setup is present
    expect(mod.auth).toBeDefined();
  });

  it("initializes when window exists and firebase SDKs are available", () => {
    jest.resetModules();
    jest.isolateModules(() => {
      jest.unmock("@/lib/firebase");
      jest.doMock("firebase/app", () => ({
        initializeApp: jest.fn(() => ({ name: "app" })),
        getApps: jest.fn(() => []),
      }));
      jest.doMock("firebase/auth", () => ({
        getAuth: jest.fn(() => ({ auth: true })),
      }));

      (global as any).window = {};
      const mod = require("@/lib/firebase");
      expect(mod.default).toBeDefined();
      expect(mod.auth).toBeDefined();
    });
  });
});