const $ = (s) => document.querySelector(s);
const $$ = (s, root) => Array.from(root.querySelectorAll(s));
function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

const IDENTITY_FULL_NAME = "ILKIN AZIMZADE";
const IDENTITY_TARGET = "LKNZMZD";
const IDENTITY_VOWELS = new Set(["A", "E", "I", "O", "U"]);
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

function setBootLogoText(text) {
  const logo = $("#bootLogo");
  if (!logo) return [];
  logo.innerHTML = "";

  const fragment = document.createDocumentFragment();
  const scan = document.createElement("span");
  scan.className = "scan-sweep";
  fragment.appendChild(scan);

  for (const character of text) {
    const span = document.createElement("span");
    span.className = "ch";
    span.textContent = character === " " ? "\u00A0" : character;
    if (IDENTITY_VOWELS.has(character)) span.classList.add("vowel");
    fragment.appendChild(span);
  }

  logo.appendChild(fragment);
  return $$(".ch", logo);
}

function createIdentitySparks(element, count = 9) {
  const rect = element.getBoundingClientRect();
  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement("i");
    spark.className = "identity-spark";
    spark.style.left = `${rect.left + rect.width / 2}px`;
    spark.style.top = `${rect.top + rect.height / 2}px`;
    const angle = Math.random() * Math.PI * 2;
    const distance = 18 + Math.random() * 42;
    spark.style.setProperty("--sx", `${Math.cos(angle) * distance}px`);
    spark.style.setProperty("--sy", `${Math.sin(angle) * distance - 12}px`);
    document.body.appendChild(spark);
    window.setTimeout(() => spark.remove(), 620);
  }
}

export async function runIdentityMorph(boot) {
  const logo = $("#bootLogo");
  if (!logo) {
    boot.classList.add("is-hidden");
    document.body.classList.remove("boot-running");
    return;
  }

  document.body.classList.add("boot-running");
  if(prefersReducedMotion()) {
    setBootLogoText(IDENTITY_TARGET);
    await wait(1800);
    boot.classList.add("is-hidden");
    document.body.classList.remove("boot-running");
    return;
  }
  setBootLogoText(IDENTITY_FULL_NAME);
  await wait(900);

  const firstLetters = $$(".ch", logo);
  for (const letter of firstLetters) {
    const text = letter.textContent.replace("\u00A0", " ");
    if (text !== " " && IDENTITY_VOWELS.has(text)) {
      createIdentitySparks(letter, 8);
      letter.classList.add("is-ejected");
      await wait(70);
    }
  }

  await wait(280);

  const beforeLetters = $$(".ch", logo).filter((letter) => !letter.classList.contains("is-ejected") && letter.textContent !== "\u00A0");
  const beforeRects = beforeLetters.map((letter) => letter.getBoundingClientRect());
  const targetLetters = setBootLogoText(IDENTITY_TARGET).filter((letter) => letter.textContent !== "\u00A0");
  const targetRects = targetLetters.map((letter) => letter.getBoundingClientRect());

  targetLetters.forEach((letter, index) => {
    const from = beforeRects[index];
    const to = targetRects[index];
    if (!from || !to) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    letter.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    letter.style.opacity = "0.78";
  });

  void logo.offsetWidth;

  targetLetters.forEach((letter) => {
    letter.style.transition = "transform 760ms cubic-bezier(.12,.92,.18,1), opacity 520ms ease";
    letter.style.transform = "translate3d(0,0,0)";
    letter.style.opacity = "1";
  });

  await wait(840);
  logo.classList.add("is-scanning", "is-locked");
  await wait(760);
  boot.classList.add("is-hidden");
  window.setTimeout(() => document.body.classList.remove("boot-running"), 720);
}
