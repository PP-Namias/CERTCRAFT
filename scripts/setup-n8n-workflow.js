// setup-n8n-workflow.js
// Automated n8n Workflow Setup for CERTCRAFT
// This script creates the complete n8n workflow via API

const https = require('https');
const http = require('http');

// Configuration
const N8N_HOST = 'localhost';
const N8N_PORT = 5678;
const N8N_BASE_URL = `http://${N8N_HOST}:${N8N_PORT}`;

// Gmail Configuration (from .env.local)
const GMAIL_EMAIL = 'jkrbn99@gmail.com';
const GMAIL_APP_PASSWORD = 'bezynffvcsabkhzp';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

// Helper function to make HTTP requests
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: N8N_HOST,
      port: N8N_PORT,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseData);
          resolve({ status: res.statusCode, data: parsed });
        } catch (error) {
          resolve({ status: res.statusCode, data: responseData });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// Complete workflow definition
const workflowDefinition = {
  name: 'CERTCRAFT Certificate Email Automation',
  active: false,
  nodes: [
    // Node 1: Webhook Trigger
    {
      parameters: {
        httpMethod: 'POST',
        path: 'certificate-email',
        responseMode: 'onReceived',
        options: {},
      },
      id: '1a2b3c4d-5e6f-7g8h-9i0j-1k2l3m4n5o6p',
      name: 'Webhook',
      type: 'n8n-nodes-base.webhook',
      typeVersion: 1,
      position: [250, 300],
      webhookId: 'certificate-email',
    },
    // Node 2: Code Node
    {
      parameters: {
        jsCode: `// Get webhook data
const items = $input.all();

// CERTCRAFT Brand Colors
const colors = {
  primary: "#0D74CE",
  accent: "#D18B00",
  neutral: {
    50: "#f8fafc",
    100: "#f1f5f9",
    200: "#e2e8f0",
    300: "#cbd5e1",
    400: "#94a3b8",
    500: "#64748b",
    600: "#475569",
    700: "#334155",
    800: "#1e293b",
    900: "#0f172a",
  },
};

// Process each item
for (const item of items) {
  const data = item.json.body || item.json;
  
  // Convert certificate image from base64
  let base64Data = data.certificateImage;
  if (base64Data && base64Data.startsWith("data:")) {
    base64Data = base64Data.split(",")[1];
  }
  
  // Create buffer for attachment
  const buffer = Buffer.from(base64Data, "base64");
  
  // Attach certificate as binary data
  item.binary = {
    certificate: {
      data: buffer.toString("base64"),
      mimeType: "image/png",
      fileName: \`\${data.recipientName.replace(/\\s+/g, '_')}_Certificate.png\`,
    },
  };
  
  // Create beautiful HTML email
  const htmlEmail = \`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>\${data.subject}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: \${colors.neutral[700]};
      background-color: \${colors.neutral[50]};
    }
    
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: white;
    }
    
    .header {
      background: linear-gradient(135deg, \${colors.primary} 0%, #0a5a9e 100%);
      padding: 40px 30px;
      text-align: center;
    }
    
    .header h1 {
      color: white;
      font-size: 28px;
      font-weight: 700;
      margin-bottom: 10px;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
    
    .header p {
      color: rgba(255, 255, 255, 0.9);
      font-size: 16px;
    }
    
    .content {
      padding: 40px 30px;
    }
    
    .greeting {
      font-size: 18px;
      color: \${colors.neutral[900]};
      margin-bottom: 20px;
      font-weight: 600;
    }
    
    .message {
      font-size: 15px;
      color: \${colors.neutral[600]};
      margin-bottom: 30px;
      line-height: 1.8;
    }
    
    .certificate-info {
      background-color: \${colors.neutral[50]};
      border-left: 4px solid \${colors.accent};
      padding: 20px;
      margin: 30px 0;
      border-radius: 4px;
    }
    
    .certificate-info h3 {
      color: \${colors.neutral[900]};
      font-size: 16px;
      margin-bottom: 12px;
      font-weight: 600;
    }
    
    .certificate-info p {
      color: \${colors.neutral[600]};
      font-size: 14px;
      margin-bottom: 8px;
    }
    
    .certificate-info strong {
      color: \${colors.neutral[800]};
      font-weight: 600;
    }
    
    .attachment-notice {
      background-color: #fef3c7;
      border: 1px solid #fde047;
      padding: 16px;
      border-radius: 8px;
      margin: 25px 0;
      text-align: center;
    }
    
    .attachment-notice p {
      color: #854d0e;
      font-size: 14px;
      margin: 0;
      font-weight: 500;
    }
    
    .attachment-icon {
      font-size: 24px;
      margin-bottom: 8px;
    }
    
    .cta-button {
      display: inline-block;
      background-color: \${colors.primary};
      color: white;
      padding: 14px 32px;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 15px;
      margin: 20px 0;
      transition: background-color 0.3s ease;
      box-shadow: 0 4px 6px rgba(13, 116, 206, 0.2);
    }
    
    .footer {
      background-color: \${colors.neutral[100]};
      padding: 30px;
      text-align: center;
      border-top: 1px solid \${colors.neutral[200]};
    }
    
    .footer-logo {
      font-size: 20px;
      font-weight: 700;
      color: \${colors.primary};
      margin-bottom: 12px;
    }
    
    .footer p {
      color: \${colors.neutral[500]};
      font-size: 13px;
      margin-bottom: 8px;
    }
    
    .footer-links {
      margin-top: 20px;
    }
    
    .footer-links a {
      color: \${colors.primary};
      text-decoration: none;
      margin: 0 10px;
      font-size: 13px;
      font-weight: 500;
    }
    
    .divider {
      height: 1px;
      background-color: \${colors.neutral[200]};
      margin: 30px 0;
    }
    
    @media only screen and (max-width: 600px) {
      .header h1 {
        font-size: 24px;
      }
      
      .content {
        padding: 30px 20px;
      }
      
      .cta-button {
        display: block;
        text-align: center;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <!-- Header -->
    <div class="header">
      <h1>🎓 CERTCRAFT</h1>
      <p>Certificate Generator</p>
    </div>
    
    <!-- Main Content -->
    <div class="content">
      <div class="greeting">
        Hello \${data.recipientName},
      </div>
      
      <div class="message">
        \${data.message || 'Congratulations on your achievement! We are pleased to present your certificate.'}
      </div>
      
      <!-- Certificate Info Box -->
      <div class="certificate-info">
        <h3>📋 Certificate Details</h3>
        <p><strong>Recipient:</strong> \${data.recipientName}</p>
        <p><strong>Email:</strong> \${data.recipientEmail}</p>
        <p><strong>Generated:</strong> \${new Date().toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })}</p>
      </div>
      
      <!-- Attachment Notice -->
      <div class="attachment-notice">
        <div class="attachment-icon">📎</div>
        <p>Your certificate is attached to this email as a high-resolution PNG image.</p>
      </div>
      
      <div class="divider"></div>
      
      <!-- Additional Information -->
      <p style="color: \${colors.neutral[600]}; font-size: 14px; margin-bottom: 10px;">
        <strong>What to do next:</strong>
      </p>
      <ul style="color: \${colors.neutral[600]}; font-size: 14px; margin-left: 20px; margin-bottom: 20px;">
        <li>Download the attached certificate image</li>
        <li>Save it to your device for your records</li>
        <li>Share it on social media or professional networks</li>
        <li>Print it for physical display</li>
      </ul>
      
      <p style="color: \${colors.neutral[500]}; font-size: 13px; margin-top: 30px;">
        If you have any questions or need assistance, please don't hesitate to reach out.
      </p>
    </div>
    
    <!-- Footer -->
    <div class="footer">
      <div class="footer-logo">CERTCRAFT</div>
      <p>Professional Certificate Generation Platform</p>
      <p style="margin-top: 15px;">© \${new Date().getFullYear()} CERTCRAFT. All rights reserved.</p>
      <div class="footer-links">
        <a href="#">Help Center</a>
        <a href="#">Contact Support</a>
        <a href="#">Privacy Policy</a>
      </div>
    </div>
  </div>
</body>
</html>\`;
  
  // Set output data for Send Email node
  item.json = {
    to: data.recipientEmail,
    subject: data.subject || 'Your Certificate from CERTCRAFT',
    htmlMessage: htmlEmail,
    attachments: 'certificate',
  };
}

return items;`,
      },
      id: '2b3c4d5e-6f7g-8h9i-0j1k-2l3m4n5o6p7q',
      name: 'Format Email',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [450, 300],
    },
    // Node 3: Send Email
    {
      parameters: {
        fromEmail: GMAIL_EMAIL,
        toEmail: '={{ $json.to }}',
        subject: '={{ $json.subject }}',
        emailType: 'html',
        message: '={{ $json.htmlMessage }}',
        options: {
          allowUnauthorizedCerts: false,
          attachments: 'certificate',
        },
      },
      credentials: {
        smtp: {
          id: 'gmail-smtp',
          name: 'Gmail SMTP',
        },
      },
      id: '3c4d5e6f-7g8h-9i0j-1k2l-3m4n5o6p7q8r',
      name: 'Send Email',
      type: 'n8n-nodes-base.emailSend',
      typeVersion: 2,
      position: [650, 300],
    },
  ],
  connections: {
    Webhook: {
      main: [
        [
          {
            node: 'Format Email',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Format Email': {
      main: [
        [
          {
            node: 'Send Email',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
  },
  settings: {
    executionOrder: 'v1',
  },
};

// Main setup function
async function setupWorkflow() {
  console.log('\n');
  log('╔════════════════════════════════════════════════════════════╗', colors.cyan);
  log('║     CERTCRAFT - n8n Workflow Automated Setup              ║', colors.cyan);
  log('╚════════════════════════════════════════════════════════════╝', colors.cyan);
  console.log('\n');

  try {
    // Step 1: Check n8n is running
    log('Step 1: Checking n8n server...', colors.bright);
    try {
      const healthCheck = await makeRequest('GET', '/healthz');
      if (healthCheck.status === 200) {
        log('✓ n8n server is running!', colors.green);
      } else {
        throw new Error('n8n server not responding correctly');
      }
    } catch (error) {
      log('✗ Cannot connect to n8n server', colors.red);
      log('  Please make sure n8n is running: n8n start', colors.yellow);
      log(`  Expected URL: ${N8N_BASE_URL}`, colors.yellow);
      process.exit(1);
    }

    console.log('\n');

    // Step 2: Create Gmail SMTP credentials
    log('Step 2: Setting up Gmail SMTP credentials...', colors.bright);
    
    const credentialData = {
      name: 'Gmail SMTP',
      type: 'smtp',
      data: {
        user: GMAIL_EMAIL,
        password: GMAIL_APP_PASSWORD,
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        ssl: false,
      },
    };

    try {
      const credResponse = await makeRequest('POST', '/rest/credentials', credentialData);
      if (credResponse.status === 200 || credResponse.status === 201) {
        log('✓ Gmail SMTP credentials created!', colors.green);
        log(`  Email: ${GMAIL_EMAIL}`, colors.cyan);
        log('  Host: smtp.gmail.com:587', colors.cyan);
      } else {
        log('⚠ Credentials may already exist (this is OK)', colors.yellow);
      }
    } catch (error) {
      log('⚠ Could not create credentials (may already exist)', colors.yellow);
    }

    console.log('\n');

    // Step 3: Create workflow
    log('Step 3: Creating CERTCRAFT workflow...', colors.bright);
    
    const workflowResponse = await makeRequest('POST', '/rest/workflows', workflowDefinition);
    
    if (workflowResponse.status === 200 || workflowResponse.status === 201) {
      const workflowId = workflowResponse.data.id;
      log('✓ Workflow created successfully!', colors.green);
      log(`  Workflow ID: ${workflowId}`, colors.cyan);
      log(`  Workflow Name: ${workflowDefinition.name}`, colors.cyan);
      
      console.log('\n');

      // Step 4: Activate workflow
      log('Step 4: Activating workflow...', colors.bright);
      
      try {
        const activateResponse = await makeRequest(
          'PATCH',
          `/rest/workflows/${workflowId}`,
          { active: true }
        );
        
        if (activateResponse.status === 200) {
          log('✓ Workflow activated!', colors.green);
        } else {
          log('⚠ Workflow created but not activated', colors.yellow);
          log('  You can activate it manually in the n8n interface', colors.yellow);
        }
      } catch (error) {
        log('⚠ Could not auto-activate workflow', colors.yellow);
        log('  Please activate it manually in n8n', colors.yellow);
      }

      console.log('\n');
      log('════════════════════════════════════════════════════════════', colors.green);
      log('✓ SUCCESS! Workflow setup complete!', colors.green);
      log('════════════════════════════════════════════════════════════', colors.green);
      console.log('\n');

      log('Webhook URL:', colors.bright);
      log(`  http://localhost:5678/webhook/certificate-email`, colors.cyan);
      console.log('\n');

      log('Next Steps:', colors.bright);
      log('  1. Open .env.local file', colors.yellow);
      log('  2. Uncomment this line:', colors.yellow);
      log('     N8N_WEBHOOK_URL=http://localhost:5678/webhook/certificate-email', colors.cyan);
      log('  3. Save the file', colors.yellow);
      log('  4. Start CERTCRAFT: pnpm dev', colors.yellow);
      log('  5. Test by sending a certificate!', colors.yellow);
      console.log('\n');

      log('View workflow:', colors.bright);
      log(`  ${N8N_BASE_URL}/workflow/${workflowId}`, colors.cyan);
      console.log('\n');

    } else {
      throw new Error(`Failed to create workflow: ${JSON.stringify(workflowResponse.data)}`);
    }

  } catch (error) {
    console.log('\n');
    log('═══════════════════════════════════════════════', colors.red);
    log('✗ Setup Failed', colors.red);
    log('═══════════════════════════════════════════════', colors.red);
    console.log('\n');
    log(`Error: ${error.message}`, colors.red);
    console.log('\n');
    log('Troubleshooting:', colors.yellow);
    log('  1. Make sure n8n is running: n8n start', colors.yellow);
    log('  2. Check n8n is accessible at http://localhost:5678', colors.yellow);
    log('  3. Try the manual setup from docs/COMPLETE-ACTIVATION-GUIDE.md', colors.yellow);
    console.log('\n');
    process.exit(1);
  }
}

// Run the setup
setupWorkflow();
