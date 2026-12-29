const { couple, date, replyBy } = document.body.dataset;

export function invitationMessage(link) {
  return `You are invited to the wedding of ${couple} on ${date}.\n\n`
    + `Open your invitation and reply by ${replyBy}:\n${link}`;
}

export function confirmationMessage({ title, fullName, reference }) {
  return `Dear ${title} ${fullName}, your place at the wedding of ${couple} on ${date} is confirmed.\n\n`
    + `Your reference number is ${reference}. Please present it at the entrance.`;
}

/** Without a phone number, WhatsApp asks the sender to choose the chat. */
export function whatsAppLink(message, phone = '') {
  return `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(message)}`;
}
