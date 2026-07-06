import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";
import 'dotenv/config';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Email sending API endpoint
  app.post("/api/rsvp", async (req, res) => {
    const { name, guests, attend, meal, msg } = req.body;
    
    // Construct the email text
    const text = `
RSVP Received: ${name}
-----------------------------
Guests: ${guests}
Attendance: ${attend}
Meal Preference: ${meal}
Message: ${msg || 'None'}
    `.trim();

    try {
      // Create a transporter using SMTP or fallback to a simple log if not configured
      const smtpEmail = process.env.SMTP_EMAIL;
      const smtpPassword = process.env.SMTP_PASSWORD;
      
      if (!smtpEmail || !smtpPassword) {
        console.warn("SMTP_EMAIL or SMTP_PASSWORD environment variables are not set. Logging RSVP locally:");
        console.log("-----------------------------------------");
        console.log(text);
        console.log("-----------------------------------------");
        return res.json({ success: true, warning: "SMTP not configured. RSVP logged to server console." });
      }

      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: smtpEmail,
          pass: smtpPassword,
        },
      });

      await transporter.sendMail({
        from: smtpEmail,
        to: "Mahired567@gmail.com",
        subject: `RSVP: ${name} - ${guests} Guests (mahipalsupriyaweddinginvite)`,
        text: text,
      });

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error sending email:", error);
      if (error.code === 'EAUTH') {
        res.status(500).json({ error: "Invalid SMTP credentials. Please configure a valid Gmail App Password in your environment settings (do not use your regular Google password)." });
      } else {
        res.status(500).json({ error: "Failed to send RSVP email: " + (error.message || "Unknown error") });
      }
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
