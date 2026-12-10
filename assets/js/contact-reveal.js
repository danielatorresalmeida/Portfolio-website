(() => {
  const decode = (codes) => String.fromCharCode(...codes);
  const email = decode([99, 97, 114, 101, 101, 114, 115, 64, 116, 111, 114, 114, 101, 115, 97, 108, 109, 101, 105, 100, 97, 46, 99, 111, 109]);
  const phoneDigits = decode([51, 53, 49, 57, 54, 50, 48, 52, 54, 56, 50, 49]);
  const phoneDisplay = `+${phoneDigits.slice(0, 3)} ${phoneDigits.slice(3, 6)} ${phoneDigits.slice(6, 9)} ${phoneDigits.slice(9)}`;
  const whatsappMessage =
    "Hi Daniela, I found your portfolio and would like to connect.";

  const contactDetails = {
    email: {
      label: email,
      href: `mailto:${email}`,
    },
    phone: {
      label: phoneDisplay,
      href: `tel:+${phoneDigits}`,
    },
    whatsapp: {
      label: phoneDisplay,
      href: `https://wa.me/${phoneDigits}?text=${encodeURIComponent(whatsappMessage)}`,
      target: "_blank",
      rel: "noopener noreferrer",
    },
  };

  function createContactLink(control) {
    const detail = contactDetails[control.dataset.contactReveal];
    if (!detail) return null;

    const link = document.createElement("a");

    for (const attribute of control.attributes) {
      if (
        attribute.name === "type" ||
        attribute.name === "data-contact-reveal" ||
        attribute.name === "data-i18n"
      ) {
        continue;
      }
      link.setAttribute(attribute.name, attribute.value);
    }

    link.classList.remove("contact-reveal");
    link.classList.add("contact-revealed");
    link.href = detail.href;
    if (detail.target) link.target = detail.target;
    if (detail.rel) link.rel = detail.rel;

    while (control.firstChild) {
      link.append(control.firstChild);
    }

    const valueNode = link.querySelector("[data-contact-value]");
    if (valueNode) {
      valueNode.textContent = detail.label;
      valueNode.removeAttribute("data-contact-value");
    } else {
      link.textContent = detail.label;
    }

    const action =
      control.dataset.contactReveal === "email"
        ? (document.documentElement.lang === "pt-PT" ? "Enviar email" : "Send an email")
        : control.dataset.contactReveal === "phone"
          ? (document.documentElement.lang === "pt-PT" ? "Ligar para este numero".replace("numero", "n\u00famero") : "Call this number")
          : "Open WhatsApp chat";
    link.setAttribute("aria-label", `${action}: ${detail.label}`);
    control.replaceWith(link);
    return link;
  }

  function revealAllContacts() {
    document
      .querySelectorAll("[data-contact-reveal]")
      .forEach((control) => createContactLink(control));
  }

  document.addEventListener("click", (event) => {
    const control = event.target.closest("[data-contact-reveal]");
    if (!control) return;
    event.preventDefault();
    createContactLink(control)?.focus();
  });

  window.addEventListener("beforeprint", revealAllContacts);
})();
