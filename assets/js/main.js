const whatsappNumber = "221775702939";

function openWhatsApp(event, sourceForm = null) {
  let message = "Bonjour ANITA COIFFURE, je souhaite prendre rendez-vous.";
  if (sourceForm) {
    const form = sourceForm;
    const name = form.querySelector('[name="name"]')?.value.trim();
    const phone = form.querySelector('[name="phone"]')?.value.trim();
    const service = form.querySelector('[name="service"]')?.value;
    const date = form.querySelector('[name="date"]')?.value;
    const note = form.querySelector('[name="message"]')?.value.trim();
    if (!name || !phone || !service || !date) return false;
    message = `Bonjour ANITA COIFFURE,\n\nJe souhaite réserver une prestation.\nNom : ${name}\nTéléphone : ${phone}\nPrestation : ${service}\nDate souhaitée : ${date}${note ? `\nMessage : ${note}` : ""}`;
  }
  window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  return true;
}

const today = new Date();
const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
document.querySelectorAll('input[type="date"][name="date"]').forEach(input => {
  input.min = localToday;
});

document.querySelectorAll("[data-whatsapp-form]").forEach(form => {
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      return;
    }
    openWhatsApp(event, form);
  });
});

const nav = document.querySelector(".navbar");
window.addEventListener("scroll", () => nav?.classList.toggle("sticky-shadow", window.scrollY > 20));

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .12 });
  document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
} else {
  document.querySelectorAll(".reveal").forEach(element => element.classList.add("visible"));
}

document.querySelectorAll(".gallery-item").forEach(item => {
  item.addEventListener("click", () => {
    const img = item.querySelector("img");
    const modalImage = document.querySelector("#galleryModalImage");
    const modalElement = document.querySelector("#galleryModal");
    if (modalImage && img && modalElement && window.bootstrap) {
      modalImage.src = img.src;
      modalImage.alt = img.alt;
      bootstrap.Modal.getOrCreateInstance(modalElement).show();
    }
  });
});

document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(btn => {
      btn.classList.remove("active");
      btn.setAttribute("aria-pressed", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");
    const filter = button.dataset.filter;
    document.querySelectorAll(".gallery-filter-item").forEach(item => {
      item.style.display = filter === "all" || item.dataset.category === filter ? "" : "none";
    });
  });
});
