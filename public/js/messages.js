const { couple, date, replyBy } = document.body.dataset;

export function invitationMessage(link) {
  return `With hearts full of joy, we invite you to celebrate our wedding on ${date}.\n\n`
    + `Your invitation is waiting for you here:\n${link}\n\n`
    + `Kindly let us know by ${replyBy} if you’ll be joining us in celebrating our love.\n\n`
    + `With love,\n${couple}`;
}

export function confirmationMessage({ title, fullName, reference }) {
  return `Dear ${title} ${fullName},\n\n`
    + `We are overjoyed that you’ll be celebrating with us. Your place at our wedding on ${date} is confirmed.\n\n`
    + `Your reference number is ${reference}. Please show it at the entrance.\n\n`
    + `With love,\n${couple}`;
}

/** Without a phone number, WhatsApp asks the sender to choose the chat. */
export function whatsAppLink(message, phone = '') {
  return `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(message)}`;
}
