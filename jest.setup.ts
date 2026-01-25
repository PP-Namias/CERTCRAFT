// jest.setup.ts
import '@testing-library/jest-dom'

// Mock global fetch and Response for tests (required for Firebase)
global.fetch = jest.fn(() =>
  Promise.resolve({
    json: () => Promise.resolve({}),
    text: () => Promise.resolve(''),
    ok: true,
    status: 200,
    statusText: 'OK',
  })
) as jest.Mock

// Mock Request for Next.js API routes
global.Request = class Request {
  public method: string
  public headers: Map<string, string>
  private _url: string
  private init?: any
  
  constructor(url: string, init?: any) {
    this._url = url
    this.init = init
    this.method = init?.method || 'GET'
    this.headers = new Map(Object.entries(init?.headers || {}))
  }
  
  get url() {
    return this._url
  }
  
  json() { return Promise.resolve(this.init?.body ? JSON.parse(this.init.body) : {}) }
  text() { return Promise.resolve(this.init?.body || '') }
} as any

// Provide a minimal Response implementation expected by Next.js server code
if (typeof (global as any).Response === 'undefined') {
  global.Response = class {
    private _body: any
    public status: number
    public statusText: string
    constructor(body?: any, init?: any) {
      this._body = body
      this.status = init?.status || 200
      this.statusText = init?.statusText || 'OK'
    }
    async json() {
      if (typeof this._body === 'string') return JSON.parse(this._body)
      return this._body
    }
    async text() {
      if (typeof this._body === 'string') return this._body
      return JSON.stringify(this._body)
    }
    get ok() {
      return this.status >= 200 && this.status < 300
    }
  } as any
  // Provide static convenience method similar to Next.js expectations
  (global as any).Response.json = (body?: any, init?: any) => {
    return new (global as any).Response(typeof body === 'string' ? body : JSON.stringify(body), init);
  }
}

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      pathname: '/',
      query: {},
      asPath: '/',
    }
  },
  usePathname() {
    return '/'
  },
  useSearchParams() {
    return new URLSearchParams()
  },
}))

// Mock Firebase
jest.mock('./src/lib/firebase', () => ({
  auth: {
    currentUser: null,
    onAuthStateChanged: jest.fn(),
    signInWithEmailAndPassword: jest.fn(),
    createUserWithEmailAndPassword: jest.fn(),
    signOut: jest.fn(),
  },
  app: {},
}))

// Mock firebase/auth functions to prevent internal errors during import
jest.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: jest.fn().mockResolvedValue({ user: {} }),
  createUserWithEmailAndPassword: jest.fn().mockResolvedValue({ user: {} }),
  signInWithPopup: jest.fn().mockResolvedValue({ user: {} }),
  GoogleAuthProvider: jest.fn(),
  signOut: jest.fn().mockResolvedValue(undefined),
  onAuthStateChanged: jest.fn(),
  updateProfile: jest.fn().mockResolvedValue(undefined),
  sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
  sendEmailVerification: jest.fn().mockResolvedValue(undefined),
}))

// Mock firebase/firestore to avoid provider initialization in tests
jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  startAfter: jest.fn(),
  Timestamp: {
    fromDate: jest.fn(),
  },
}))

// Mock NextRequest/NextResponse to avoid edge runtime internals in tests
jest.mock('next/server', () => ({
  NextResponse: {
    json: (body: any, init?: any) => ({
      status: init?.status || 200,
      ok: init?.status ? init.status >= 200 && init.status < 300 : true,
      json: async () => body,
      text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
    }),
  },
  NextRequest: class {
    url: string
    method: string
    headers: Map<string, string>
    private init?: any
    constructor(url: string, init?: any) {
      this.url = url
      this.init = init
      this.method = init?.method || 'GET'
      this.headers = new Map(Object.entries(init?.headers || {}))
    }
    async json() { return Promise.resolve(this.init?.body ? JSON.parse(this.init.body) : {}) }
  },
}))

// Mock environment variables
process.env.NEXT_PUBLIC_FIREBASE_API_KEY = 'test-api-key'
process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = 'test.firebaseapp.com'
process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = 'test-project'
process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = 'test.appspot.com'
process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = '123456789'
process.env.NEXT_PUBLIC_FIREBASE_APP_ID = 'test-app-id'
// Test n8n webhook URL for API tests
process.env.N8N_WEBHOOK_URL = 'http://localhost/test-n8n'

// Suppress console errors during tests (optional)
global.console = {
  ...console,
  error: jest.fn(),
  warn: jest.fn(),
}

// JSDOM canvas polyfills (add missing methods used in tests)
if (!HTMLCanvasElement.prototype.getContext) {
  HTMLCanvasElement.prototype.getContext = function () {
    return {
      measureText: () => ({ width: 100 }),
      fillText: () => {},
      scale: () => {},
      save: () => {},
      restore: () => {},
      beginPath: () => {},
      clearRect: () => {},
      fillRect: () => {},
      getImageData: () => ({ data: [] }),
    } as any;
  };
}

Object.defineProperty(HTMLCanvasElement.prototype, 'toDataURL', {
  value: function() { return 'data:image/png;base64,mock'; },
  configurable: true,
  writable: true,
});

Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
  value: function(cb: any) { cb(new Blob([''], { type: 'image/png' })); },
  configurable: true,
  writable: true,
});
