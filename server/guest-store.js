import { randomInt, randomUUID } from 'node:crypto';
import { createDocument } from './document.js';

export const GuestStatus = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  DECLINED: 'declined', // the hosts turned the request down
  REGRETS: 'regrets', // the guest cannot attend
});

// Leaves out characters that are easy to confuse, such as 0 and O.
const REFERENCE_CHARACTERS = 'ACDEFHJKMNPRTUVWXY34679';
const REFERENCE_LENGTH = 4;

/** All reading and writing of the guest list. */
export function createGuestStore(store) {
  const guestList = createDocument(store, 'guest-list', { autoApprove: false, guests: [] });

  return {
    /** Newest replies first. */
    async read() {
      const { autoApprove, guests } = await guestList.read();
      return { autoApprove, guests: guests.toReversed() };
    },

    /** Returns the new guest, or null when this person has already replied. */
    add({ title, fullName, phone, side, attending }) {
      return guestList.update((list) => {
        if (list.guests.some((guest) => isSamePerson(guest, { phone, fullName }))) return null;

        const guest = {
          id: randomUUID(),
          reference: createReference(list.guests),
          title,
          fullName,
          phone,
          side,
          status: initialStatus(attending, list.autoApprove),
          notified: false,
          createdAt: new Date().toISOString(),
        };
        list.guests.push(guest);
        return guest;
      });
    },

    /** Returns the updated guest, or undefined when there is no such guest. */
    update(id, changes) {
      return guestList.update((list) => {
        const guest = list.guests.find((candidate) => candidate.id === id);
        return guest && Object.assign(guest, changes);
      });
    },

    /** Returns whether a guest was removed. */
    remove(id) {
      return guestList.update((list) => {
        const index = list.guests.findIndex((guest) => guest.id === id);
        if (index === -1) return false;
        list.guests.splice(index, 1);
        return true;
      });
    },

    setAutoApprove(enabled) {
      return guestList.update((list) => { list.autoApprove = enabled; });
    },
  };
}

function initialStatus(attending, autoApprove) {
  if (!attending) return GuestStatus.REGRETS;
  return autoApprove ? GuestStatus.APPROVED : GuestStatus.PENDING;
}

function isSamePerson(guest, { phone, fullName }) {
  return guest.phone === phone && guest.fullName.toLowerCase() === fullName.toLowerCase();
}

function createReference(guests) {
  const randomCharacter = () => REFERENCE_CHARACTERS[randomInt(REFERENCE_CHARACTERS.length)];
  let reference;
  do {
    reference = Array.from({ length: REFERENCE_LENGTH }, randomCharacter).join('');
  } while (guests.some((guest) => guest.reference === reference));
  return reference;
}
