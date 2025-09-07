import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { task, metadata } from "@trigger.dev/sdk/v3";

// Helper function to sanitize filename and convert to snake_case
function sanitizeFilename(filename: string): string {
  if (!filename || typeof filename !== 'string') {
    return `facility_research_summary_${Date.now()}`;
  }
  
  return filename
    .replace(/[^a-zA-Z0-9\s-]/g, '') // Remove special characters except spaces and hyphens
    .replace(/\s+/g, '_') // Replace spaces with underscores
    .replace(/-+/g, '_') // Replace hyphens with underscores
    .replace(/_+/g, '_') // Replace multiple underscores with single underscore
    .toLowerCase() // Convert to lowercase
    .trim() // Remove leading/trailing whitespace
    .replace(/^_+|_+$/g, ''); // Remove leading/trailing underscores
}

// Initialize S3 client for R2
const s3Client = new S3Client({
  // How to authenticate to R2: https://developers.cloudflare.com/r2/api/s3/tokens/
  region: "auto",
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
  },
});

export const generateHtmlAndUpload = task({
  id: "generate-html-and-upload",
  run: async (
    payload: { report: string; title?: string; name?: string }
  ) => {
    try {
      // Step 3 starts at 85% and goes to 100%
      metadata.parent.set("status", { 
        progress: 85, 
        label: "Step 3/3: Starting HTML generation..." 
      });

      // Create a complete HTML document with professional styling
      const htmlContent = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${payload.title || "Facility Research Summary"}</title>
    <style>
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; 
            max-width: 900px; 
            margin: 0 auto;
            padding: 40px 20px; 
            line-height: 1.6; 
            color: #333;
            background-color: #ffffff;
        }
        
        @media (max-width: 768px) {
            body {
                padding: 20px 15px;
            }
        }
        
        .date {
            color: #7f8c8d;
            font-size: 0.9em;
            margin-bottom: 20px;
        }
        
        h1, h2, h3, h4 { 
            color: #2c3e50; 
            margin-top: 30px; 
        }
        h1 { 
            border-bottom: 3px solid #3498db; 
            padding-bottom: 15px; 
            font-size: 2.2em;
            text-align: left; /* Remove any center alignment */
        }
        h2 { 
            border-bottom: 1px solid #bdc3c7; 
            padding-bottom: 10px; 
            font-size: 1.8em; 
        }
        h3 { font-size: 1.4em; }
        p { margin-bottom: 15px; }
        ul, ol { 
            margin-left: 20px; 
            margin-bottom: 15px; 
        }
        li { margin-bottom: 8px; }
        
        blockquote { 
            border-left: 4px solid #3498db; 
            margin: 20px 0;
            padding-left: 20px; 
            background-color: #f8f9fa;
            padding: 15px 20px;
            font-style: italic; 
        }
        
        strong { color: #2c3e50; }
        em { color: #7f8c8d; }
        a { color: #3498db; text-decoration: none; }
        a:hover { text-decoration: underline; }
        
        /* Enhanced table styles */
        .table-container {
            overflow-x: auto;
            margin: 20px 0;
        }
        
        table {
            border-collapse: collapse;
            width: 100%; 
            margin: 20px 0; 
            border: 2px solid #bdc3c7;
            font-size: 0.9em;
            background-color: #ffffff;
        }
        
        thead {
            background-color: #34495e;
            color: white;
        }
        
        tbody {
            background-color: #ffffff;
        }
        
        th, td {
            border: 1px solid #bdc3c7; 
            padding: 12px 8px; 
            text-align: left;
            vertical-align: top;
            word-wrap: break-word;
        }
        
        th {
            background-color: #34495e; 
            font-weight: bold;
            color: white;
            text-align: center;
            font-size: 0.85em;
            border: 1px solid #2c3e50;
        }
        
        td {
            font-size: 0.85em;
            line-height: 1.4;
            border: 1px solid #bdc3c7;
        }
        
        tr:nth-child(even) {
            background-color: #f8f9fa;
        }
        
        /* Special sections styling */
        .facility-profile {
            margin: 30px 0;
            padding: 25px;
            background: #f9fafb;
            border-left: 4px solid #3498db;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.05);
        }
        
        .facility-profile h3 {
            margin-top: 0;
            color: #2c3e50;
            border-bottom: 2px solid #3498db;
            padding-bottom: 10px;
            margin-bottom: 20px;
        }
        
        .facility-profile p {
            margin-bottom: 12px;
        }
        
        .facility-profile ul {
            margin-bottom: 15px;
        }
        
        .questions-grid {
            margin: 25px 0;
        }
        
        .question-item {
            padding: 18px;
            margin-bottom: 15px;
            background: #ffffff;
            border: 1px solid #e1e4e8;
            border-radius: 8px;
            transition: box-shadow 0.2s ease;
        }
        
        .question-item:hover {
            box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        }
        
        .question-header {
            display: flex;
            align-items: flex-start;
            gap: 12px;
        }
        
        .question-number {
            min-width: 24px;
            height: 24px;
            background: #3498db;
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            font-size: 0.85em;
            flex-shrink: 0;
        }
        
        .question-content {
            flex: 1;
        }
        
        .question-text {
            font-weight: 500;
            color: #2c3e50;
            line-height: 1.5;
            margin-bottom: 6px;
        }
        
        .question-context {
            color: #7f8c8d;
            font-size: 0.88em;
            line-height: 1.4;
        }
        
        .facility-recommendations {
            margin: 25px 0;
        }
        
        .analyst-picks {
            margin: 25px 0;
            padding: 20px;
            background-color: #e8f4f8;
            border-radius: 5px;
        }
        
        .analyst-picks h3 {
            margin-top: 15px;
        }
        
        .action-steps {
            margin: 25px 0;
        }
        
        .step {
            padding: 18px;
            margin-bottom: 15px;
            background: #ffffff;
            border-left: 3px solid #3498db;
            border-radius: 4px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        
        .step-header {
            display: flex;
            align-items: center;
            gap: 10px;
            margin-bottom: 8px;
        }
        
        .step-number {
            color: #3498db;
            font-weight: bold;
            font-size: 1.1em;
        }
        
        .step-title {
            font-weight: 600;
            color: #2c3e50;
            font-size: 1.05em;
        }
        
        .step-description {
            color: #5a6c7d;
            line-height: 1.5;
            margin-left: 0;
        }
        
        /* Print styles */
        @media print {
            body {
                margin: 0;
                padding: 20px;
            }
            .no-print {
                display: none;
            }
            table {
                page-break-inside: avoid;
            }
        }
        
        /* Contour branding */
        .contour-logo {
            display: inline-block;
            font-weight: 600;
            color: #2c3e50;
            font-size: 1.1em;
        }
        
        /* Footer */
        .footer {
            margin-top: 50px; 
            padding: 30px 20px 20px;
            background: linear-gradient(to bottom, #f8f9fa 0%, #ffffff 100%);
            border-top: 2px solid #e1e4e8; 
            text-align: center; 
            color: #6c757d;
        }
        
        .footer-brand {
            margin-bottom: 10px;
        }
        
        .footer-brand .contour-logo {
            font-size: 1.3em;
            margin-bottom: 5px;
        }
        
        .footer-tagline {
            font-style: italic;
            color: #7f8c8d;
            font-size: 0.95em;
            margin-bottom: 15px;
        }
        
        .footer-note {
            font-size: 0.85em;
            color: #95a5a6;
            margin-top: 10px;
        }
    </style>
</head>
<body>
    <div class="date">Generated on ${new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    })}</div>
    
    <div class="report-content">
        ${payload.report}
    </div>
    
    <div class="footer">
        <div class="footer-brand">
            <div class="contour-logo">Contour</div>
            <div class="footer-tagline">Your trusted guide through senior care decisions</div>
        </div>
        <p class="footer-note">This personalized report was created just for you based on comprehensive facility data and research.</p>
        <p class="footer-note">Questions? Visit <a href="https://contourcare.org">contourcare.org</a> or speak with our care advisors.</p>
    </div>
</body>
</html>`;

      metadata.parent.set("status", { 
        progress: 88, 
        label: "Step 3/3: Preparing HTML document..." 
      });

      // Sanitize the filename
      let sanitizedName = payload.name || `facility_research_summary_${Date.now()}`;
      const originalName = sanitizedName;
      sanitizedName = sanitizeFilename(sanitizedName);
      
      const key = `${sanitizedName}.html`;
      
      console.log(`Filename sanitization: "${originalName}" -> "${key}"`);
      
      metadata.parent.set("status", { 
        progress: 92, 
        label: "Step 3/3: Uploading HTML to storage..." 
      });
      
      // Convert HTML string to Buffer for upload
      const htmlBuffer = Buffer.from(htmlContent, 'utf-8');
      
      // Upload to R2
      await s3Client.send(
        new PutObjectCommand({
          Bucket: process.env.R2_BUCKET,
          Key: key,
          Body: htmlBuffer,
          ContentType: "text/html; charset=utf-8",
          // Make the object publicly readable
          ACL: "public-read",
          // Add cache control headers for better performance
          CacheControl: "public, max-age=3600",
        }),
      );

      // Generate the public URL using our API endpoint
      const baseUrl = process.env.URL || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
      const publicUrl = `${baseUrl}/api/html/${key}`;

      console.log(`HTML uploaded successfully: ${publicUrl}`);

      metadata.parent.set("status", { 
        progress: 100, 
        label: "Complete! Report ready for viewing" 
      });

      return {
        key,
        title: payload.title || "Facility Research Summary",
        htmlLocation: publicUrl,
      };
    } catch (error) {
      console.error("Error generating HTML:", error);
      metadata.parent.set("status", { 
        progress: 85, 
        label: "Error generating HTML report",
        error: error instanceof Error ? error.message : String(error)
      });
      throw error;
    }
  },
});