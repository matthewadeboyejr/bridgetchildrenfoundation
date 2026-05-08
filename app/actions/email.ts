'use server'

const getBaseUrl = () => {
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:3000';
  }
  return 'https://bridgetchildrenfoundation.org';
};

export async function sendInviteEmail(candidateEmail: string, candidateName: string | null, inviteLink: string) {
  try {
    const apiKey = process.env.BREVO_API_KEY;
    
    if (!apiKey) {
      console.warn("BREVO_API_KEY is not configured.");
      return { success: false, error: "Email configuration missing on the server. Please add BREVO_API_KEY." };
    }

    const recipientName = candidateName || 'Scholar';
    
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'api-key': apiKey
      },
      body: JSON.stringify({
        sender: {
          name: "Bridget Children Foundation",
          email: "hello@bridgetchildrenfoundation.org"
        },
        to: [
          {
            email: candidateEmail,
            name: recipientName
          }
        ],
        subject: "Bridget Foundation Scholarship Invitation",
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; line-height: 1.6;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h2 style="color: #1e3a8a; margin: 0;">Bridget Foundation</h2>
              <p style="color: #64748b; margin: 5px 0 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Scholarship Program</p>
            </div>
            
            <p>Hello ${recipientName},</p>
            
            <p>Congratulations! You have been selected to apply for the Bridget Foundation Scholarship program.</p>
            
            <p>To proceed with your application, you must complete your onboarding profile and upload the required supporting documents using your unique, secure invitation link below.</p>
            
            <div style="margin: 40px 0; text-align: center;">
              <a href="${inviteLink}" style="background-color: #1e3a8a; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Complete Onboarding Profile</a>
            </div>
            
            <p style="font-size: 13px; color: #64748b; background-color: #f8fafc; padding: 15px; border-radius: 8px;">
              <strong>Note:</strong> If the button above doesn't work, please copy and paste the following link directly into your browser:<br/>
              <a href="${inviteLink}" style="color: #2563eb; word-break: break-all; text-decoration: underline; margin-top: 5px; display: block;">${inviteLink}</a>
            </p>
            
            <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
              <p style="font-size: 14px; color: #64748b; margin: 0;">Best regards,<br/><strong>The Bridget Children Foundation Team</strong></p>
            </div>
          </div>
        `
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Brevo API Error:", errorData);
      return { success: false, error: errorData.message || "Failed to send email via Brevo." };
    }

    return { success: true };
  } catch (error: any) {
    console.error("Failed to send email:", error);
    return { success: false, error: error.message || "Internal server error while sending email." };
  }
}

export async function sendStatusUpdateEmail(candidateEmail: string, candidateName: string | null, newStatus: string, tempPassword?: string) {
  try {
    const apiKey = process.env.BREVO_API_KEY;
    
    if (!apiKey) {
      console.warn("BREVO_API_KEY is not configured.");
      return { success: false, error: "Email configuration missing on the server. Please add BREVO_API_KEY." };
    }

    const recipientName = candidateName || 'Scholar';
    let subject = "Update on your Bridget Foundation Scholarship Application";
    let bodyContent = "";

    if (newStatus === 'meets_expectations') {
      subject = "Congratulations! Welcome to the Bridget Foundation";
      bodyContent = `
        <p>Congratulations! We are thrilled to inform you that your profile has been approved for the Bridget Foundation Scholarship program.</p>
        <p>An official student account has been created for you. You can now access your Student Dashboard to track your scholarship status and performance.</p>
        
        <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; border: 1px solid #e2e8f0;">
          <h3 style="margin-top: 0; color: #1e3a8a; font-size: 16px;">Your Login Credentials:</h3>
          <p style="margin: 5px 0;"><strong>Email:</strong> ${candidateEmail}</p>
          <p style="margin: 5px 0;"><strong>Temporary Password:</strong> <code style="background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-weight: bold;">${tempPassword || 'Check with admin'}</code></p>
        </div>
        
        <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #b45309;"><strong>Important Next Step:</strong> Please click the button below to log in to your dashboard. You will be required to change your temporary password immediately upon your first login for security purposes.</p>
        </div>
        
        <div style="margin: 40px 0; text-align: center;">
          <a href="${getBaseUrl()}/login" style="background-color: #1e3a8a; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Login to Dashboard</a>
        </div>
        
        <p>Welcome to the Bridget Children Foundation family!</p>
      `;
    } else if (newStatus === 'grace_period') {
      bodyContent = `
        <p>Your profile has been reviewed by our team.</p>
        <p>Currently, your application has been placed in a <strong>grace period</strong>, which means we require some additional time or information to process your status.</p>
        <p>If any further action is required from you, we will contact you directly.</p>
      `;
    } else if (newStatus === 'ineligible') {
      bodyContent = `
        <p>Thank you for your interest in the Bridget Foundation Scholarship.</p>
        <p>After careful review of your profile and documents, we regret to inform you that your application <strong>does not meet our eligibility criteria</strong> at this time.</p>
        <p>We wish you the best in your future academic endeavors.</p>
      `;
    } else {
      // Don't send emails for other statuses (e.g. pending_review)
      return { success: true, message: "No email template for this status." };
    }
    
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'api-key': apiKey
      },
      body: JSON.stringify({
        sender: {
          name: "Bridget Children Foundation",
          email: "hello@bridgetchildrenfoundation.org"
        },
        to: [
          {
            email: candidateEmail,
            name: recipientName
          }
        ],
        subject: subject,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; line-height: 1.6;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h2 style="color: #1e3a8a; margin: 0;">Bridget Foundation</h2>
              <p style="color: #64748b; margin: 5px 0 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Scholarship Update</p>
            </div>
            
            <p>Hello ${recipientName},</p>
            
            ${bodyContent}
            
            <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
              <p style="font-size: 14px; color: #64748b; margin: 0;">Best regards,<br/><strong>The Bridget Children Foundation Team</strong></p>
            </div>
          </div>
        `
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Brevo API Error:", errorData);
      return { success: false, error: errorData.message || "Failed to send email via Brevo." };
    }

    return { success: true };
  } catch (error: any) {
    console.error("Failed to send status email:", error);
    return { success: false, error: error.message || "Internal server error while sending email." };
  }
}

export async function sendPaymentNotificationEmail(studentEmail: string, studentName: string, amount: number, term: string, session: string) {
  try {
    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) return { success: false, error: "BREVO_API_KEY missing" };

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'api-key': apiKey
      },
      body: JSON.stringify({
        sender: { name: "Bridget Children Foundation", email: "hello@bridgetchildrenfoundation.org" },
        to: [{ email: studentEmail, name: studentName }],
        subject: "Stipend Disbursement Notification",
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; line-height: 1.6;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h2 style="color: #1e3a8a; margin: 0;">Bridget Foundation</h2>
              <p style="color: #64748b; margin: 5px 0 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Financial Update</p>
            </div>
            <p>Hello ${studentName},</p>
            <p>We are pleased to inform you that your stipend for <strong>${term} (${session})</strong> has been successfully disbursed.</p>
            <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 25px; border-radius: 12px; margin: 30px 0; text-align: center;">
              <p style="margin: 0; color: #166534; font-size: 14px; font-weight: bold; text-transform: uppercase;">Amount Disbursed</p>
              <h1 style="margin: 10px 0 0 0; color: #15803d; font-size: 36px; font-weight: 900;">₦${amount.toLocaleString()}</h1>
            </div>
            <p>Please check your registered bank account. This payment has been recorded in your student dashboard history.</p>
            <p>Best regards,<br/><strong>The Bridget Children Foundation Team</strong></p>
          </div>
        `
      })
    });

    return { success: response.ok };
  } catch (error) {
    return { success: false };
  }
}

export async function sendPerformanceRequestEmail(studentEmail: string, studentName: string) {
  try {
    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) return { success: false, error: "BREVO_API_KEY missing" };

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'api-key': apiKey },
      body: JSON.stringify({
        sender: { name: "Bridget Children Foundation", email: "hello@bridgetchildrenfoundation.org" },
        to: [{ email: studentEmail, name: studentName }],
        subject: "Action Required: Academic Performance Update",
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
            <h2 style="color: #1e3a8a;">Performance Update Requested</h2>
            <p>Hello ${studentName},</p>
            <p>The Bridget Foundation requires your latest academic performance records to maintain your scholarship status.</p>
            <p>Please log in to your dashboard and upload your official transcript for the most recent semester.</p>
            <div style="margin: 30px 0; text-align: center;">
              <a href="${getBaseUrl()}/dashboard/performance" style="background-color: #1e3a8a; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Upload Results Now</a>
            </div>
            <p>Best regards,<br/><strong>The Bridget Children Foundation Team</strong></p>
          </div>
        `
      })
    });
    return { success: response.ok };
  } catch (error) { return { success: false }; }
}

export async function sendBroadcastEmail(recipients: {email: string, name: string}[], subject: string, message: string) {
  try {
    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) return { success: false, error: "BREVO_API_KEY missing" };

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'api-key': apiKey },
      body: JSON.stringify({
        sender: { name: "Bridget Children Foundation", email: "hello@bridgetchildrenfoundation.org" },
        to: recipients,
        subject: subject,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; line-height: 1.6;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h2 style="color: #1e3a8a; margin: 0;">Bridget Foundation</h2>
              <p style="color: #64748b; margin: 5px 0 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Broadcast Announcement</p>
            </div>
            <div style="white-space: pre-wrap; margin-bottom: 40px;">${message}</div>
            <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
              <p style="font-size: 14px; color: #64748b; margin: 0;">Best regards,<br/><strong>The Bridget Children Foundation Team</strong></p>
            </div>
          </div>
        `
      })
    });
    return { success: response.ok };
  } catch (error) { return { success: false }; }
}
