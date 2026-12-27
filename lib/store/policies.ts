export const RETURN_WINDOW_DAYS = 7;
export const RETURN_WINDOW_MS = RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
export const REFUND_PROCESSING_WORKING_DAYS = 7;

export const STANDARD_SHIPPING_METHOD = "Standard shipping (3-4 kg)";
export const STANDARD_SHIPPING_PRICE = 350;
export const PAYMENT_METHOD = "Cash on delivery";

export const STORE_CONTACT = {
  phone: "+923270086607",
  email: "hamzashahbaz9121@gmail.com",
  whatsappUrl: "https://wa.me/923270086607",
} as const;

export const RETURN_POLICY_SECTIONS = [
  {
    title: "Eligibility",
    items: [
      `Return or exchange requests must be made within ${RETURN_WINDOW_DAYS} days of delivery.`,
      "Items must be unused, unwashed, undamaged by the customer, and in their original tags and packaging.",
      "Damaged, defective, or incorrect items are also eligible.",
    ],
  },
  {
    title: "Exclusions",
    items: [
      "Used, washed, altered, stitched, or customized items are excluded.",
      "Items without tags are excluded.",
      "These exclusions do not apply to faulty or incorrect items sent by CLOTHIX.",
    ],
  },
  {
    title: "How to request a return or exchange",
    items: [
      "Logged-in customers can go to My Orders, open the delivered order, and choose Return / Exchange.",
      "Guests should contact CLOTHIX with their order ID.",
      "Send photos of damaged or incorrect items to the store contact.",
      "Wait for approval before sending the parcel.",
    ],
  },
  {
    title: "Refunds and exchanges",
    items: [
      "Exchanges depend on stock availability. If an exchange is unavailable, a refund will be offered.",
      "Items are inspected after they are received.",
      `Approved refunds are paid by bank transfer or mobile wallet within ${REFUND_PROCESSING_WORKING_DAYS} working days after inspection.`,
    ],
  },
  {
    title: "Return shipping",
    items: [
      "CLOTHIX pays return shipping for damaged, defective, or incorrect items.",
      "Customers pay return shipping for size, color, or change-of-mind returns.",
      "Original delivery charges are refunded only when the item was faulty or incorrect.",
    ],
  },
] as const;

export const STORE_POLICY_SECTIONS = [
  {
    title: "Shipping and delivery",
    items: [
      `Shipping: ${STANDARD_SHIPPING_METHOD} — Rs. ${STANDARD_SHIPPING_PRICE.toLocaleString()}.`,
      "Coverage is all over Pakistan.",
      "Orders are processed within 1-2 working days.",
      "Estimated delivery is 3-7 working days after order confirmation. Remote areas may take longer.",
    ],
  },
  {
    title: "Payment",
    items: [PAYMENT_METHOD],
  },
  {
    title: "Cancellations",
    items: [
      "Orders can be cancelled free of charge before they are shipped.",
      "To cancel, contact CLOTHIX by phone/WhatsApp or email with your order ID.",
      "A cancellation is confirmed only when CLOTHIX replies.",
      "Shipped orders cannot be cancelled. After delivery, the return and exchange policy applies.",
      `If payment was already received, it will be refunded within ${REFUND_PROCESSING_WORKING_DAYS} working days after cancellation is confirmed.`,
      "CLOTHIX may cancel an order if an item is unavailable or the details cannot be verified, and will inform the customer.",
    ],
  },
] as const;
