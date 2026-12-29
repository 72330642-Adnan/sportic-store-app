import "dotenv/config";

// Send order notifications using EmailJS
export async function sendOrderEmail({
  email,
  customerName,
  orderId,
  totalPrice,
  status,
  event
}) {
  try {
    // Check if email notifications are enabled
    if (process.env.EMAIL_ENABLED !== "true") {
      return "skipped";
    }

    // Allow only approved email addresses
    const recipient = email.trim().toLowerCase();

    const allowedRecipients = (
      process.env.EMAIL_ALLOWED_RECIPIENTS || ""
    )
      .split(",")
      .map((address) => address.trim().toLowerCase());

    if (!allowedRecipients.includes(recipient)) {
      return "skipped";
    }

    // Select the correct email template
    const templateId =
      event === "confirmation"
        ? process.env.EMAILJS_CONFIRMATION_TEMPLATE_ID
        : process.env.EMAILJS_STATUS_TEMPLATE_ID;

    // Check EmailJS configuration
    if (
      !process.env.EMAILJS_SERVICE_ID ||
      !process.env.EMAILJS_PUBLIC_KEY ||
      !process.env.EMAILJS_PRIVATE_KEY ||
      !templateId
    ) {
      console.error("EmailJS configuration is missing");
      return "failed";
    }

    // Format order status
    const formattedStatus =
      status.charAt(0).toUpperCase() + status.slice(1);

    // Prepare email data
    const emailData = {
      service_id: process.env.EMAILJS_SERVICE_ID,
      template_id: templateId,
      user_id: process.env.EMAILJS_PUBLIC_KEY,
      accessToken: process.env.EMAILJS_PRIVATE_KEY,

      template_params: {
        to_email: recipient,
        customer_name: customerName,
        order_id: orderId,
        total_price: Number(totalPrice).toFixed(2),
        order_status: formattedStatus
      }
    };

    // Send email request
    const response = await fetch(
      "https://api.emailjs.com/api/v1.0/email/send",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(emailData),
        signal: AbortSignal.timeout(8000)
      }
    );

    if (!response.ok) {
      console.error("EmailJS error:", response.status);
      return "failed";
    }

    console.log("Order email accepted successfully");
    return "accepted";

  } catch (error) {
    console.error("Email notification failed:", error.name);
    return "failed";
  }
}