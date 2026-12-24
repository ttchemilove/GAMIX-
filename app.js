
import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  addDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// UID ADMINISTRATEUR PRINCIPAL — KORIJЕ
const ADMIN_UID = "ZVRrZbwYkVZuRlmdbQie2iCktZQ2";

const REGISTRATION_FEE = 500;
const WHATSAPP_GROUP_LINK = "https://chat.whatsapp.com/HDxJpIeNa082ulFRcn0VN6?s=sh&p=a&iam=2";

const el = id => document.getElementById(id);

let currentUser = null;
let currentRole = null;
let isAdmin = false;

let stopProducts = null;
let stopRegistrations = null;
let stopMyRegistration = null;
let stopApprovedTeams = null;
let stopMyOrders = null;
let stopAdminOrders = null;
let stopDlsPackages = null;
let stopUsers = null;

let dlsPackages = [];
let selectedDlsPackage = null;

function msg(id, text) {
  if (el(id)) el(id).textContent = text;
}

function formatHTG(n) {
  return Number(n || 0).toLocaleString("fr-FR") + " HTG";
}

function validUrl(v) {
  return !v || /^https?:\/\//i.test(v);
}

function safeStop(name) {
  if (name && typeof name === "function") name();
}

function togglePassword(inputId, buttonId) {
  const input = el(inputId);
  const button = el(buttonId);

  if (!input || !button) return;

  button.onclick = () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.textContent = show ? "🙈" : "👁️";
  };
}

togglePassword("password", "showPassword");
togglePassword("loginPassword", "showLoginPassword");

// =====================================
// INSCRIPTION
// =====================================

if (el("register")) {
  el("register").onclick = async () => {
    const name = el("fullName").value.trim();
    const email = el("email").value.trim();
    const password = el("password").value;

    if (!name || !email || !password)
      return msg("accountMessage", "Veuillez remplir tous les champs.");

    if (password.length < 6)
      return msg("accountMessage", "Le mot de passe doit contenir au moins 6 caractères.");

    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);

      await updateProfile(result.user, { displayName: name });

      await setDoc(doc(db, "users", result.user.uid), {
        name,
        email,
        role: "buyer",
        createdAt: serverTimestamp()
      });

      msg("accountMessage", "Compte client créé avec succès !");
    } catch (e) {
      msg("accountMessage", "Erreur : " + e.message);
    }
  };
}

// =====================================
// CONNEXION
// =====================================

if (el("login")) {
  el("login").onclick = async () => {
    try {
      await signInWithEmailAndPassword(
        auth,
        el("loginEmail").value.trim(),
        el("loginPassword").value
      );

      msg("accountMessage", "Connexion réussie !");
    } catch (e) {
      msg("accountMessage", "Erreur : " + e.message);
    }
  };
}

// =====================================
// MOT DE PASSE OUBLIÉ
// =====================================

if (el("reset")) {
  el("reset").onclick = async () => {
    const email = el("loginEmail").value.trim();

    if (!email)
      return msg("accountMessage", "Entrez votre adresse e-mail.");

    try {
      await sendPasswordResetEmail(auth, email);
      msg("accountMessage", "Consultez votre boîte e-mail.");
    } catch (e) {
      msg("accountMessage", "Erreur : " + e.message);
    }
  };
}

// =====================================
// DÉCONNEXION
// =====================================

if (el("logout")) {
  el("logout").onclick = async () => {
    try {
      await signOut(auth);
      msg("accountMessage", "Vous êtes déconnecté.");
    } catch (e) {
      msg("accountMessage", "Erreur : " + e.message);
    }
  };
}

// =====================================
// APPARENCE GAMIX
// =====================================

function applySiteAppearance(data = {}) {
  const vals = {
    bgColor: data.bgColor || "#07111f",
    cardColor: data.cardColor || "#14243a",
    buttonColor: data.buttonColor || "#0284c7",
    textColor: data.textColor || "#ffffff"
  };

  document.documentElement.style.setProperty("--gamix-bg", vals.bgColor);
  document.documentElement.style.setProperty("--gamix-card", vals.cardColor);
  document.documentElement.style.setProperty("--gamix-button", vals.buttonColor);
  document.documentElement.style.setProperty("--gamix-text", vals.textColor);

  document.body.style.backgroundColor = vals.bgColor;
  document.body.style.color = vals.textColor;

  const logo = el("gamixSiteLogo");

  if (logo) {
    if (validUrl(data.logoUrl) && data.logoUrl) {
      logo.src = data.logoUrl;
      logo.classList.remove("hidden");
      logo.onerror = () => logo.classList.add("hidden");
    } else {
      logo.classList.add("hidden");
    }
  }

  if (el("siteLogoUrl")) el("siteLogoUrl").value = data.logoUrl || "";

  for (const [id, key] of [
    ["siteBgColor", "bgColor"],
    ["siteCardColor", "cardColor"],
    ["siteButtonColor", "buttonColor"],
    ["siteTextColor", "textColor"]
  ]) {
    if (el(id)) el(id).value = vals[key];
  }
}

async function loadSiteAppearance() {
  try {
    const s = await getDoc(doc(db, "settings", "siteAppearance"));
    applySiteAppearance(s.exists() ? s.data() : {});
  } catch (e) {
    console.error(e);
    applySiteAppearance({});
  }
}

if (el("saveSiteAppearance")) {
  el("saveSiteAppearance").onclick = async () => {
    if (!isAdmin)
      return msg("siteAppearanceMessage", "Accès administrateur refusé.");

    const logoUrl = el("siteLogoUrl").value.trim();

    if (!validUrl(logoUrl))
      return msg("siteAppearanceMessage", "Lien logo invalide.");

    const data = {
      logoUrl,
      bgColor: el("siteBgColor").value,
      cardColor: el("siteCardColor").value,
      buttonColor: el("siteButtonColor").value,
      textColor: el("siteTextColor").value,
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(doc(db, "settings", "siteAppearance"), data);
      applySiteAppearance(data);
      msg("siteAppearanceMessage", "Apparence GAMIX enregistrée.");
    } catch (e) {
      msg("siteAppearanceMessage", "Erreur : " + e.message);
    }
  };
}

// =====================================
// PRODUITS GAMIX
// =====================================

function displayProducts() {
  const c = el("publishedProducts");
  if (!c) return;

  safeStop(stopProducts);

  stopProducts = onSnapshot(
    collection(db, "products"),
    s => {
      c.replaceChildren();

      if (s.empty) {
        c.textContent = "Aucun produit disponible pour le moment.";
        return;
      }

      s.forEach(d => {
        const p = { id: d.id, ...d.data() };

        if (p.active === false) return;

        const card = document.createElement("article");
        card.className = "product-card";
        card.dataset.category = p.category || "";

        if (p.imageUrl) {
          const im = document.createElement("img");
          im.className = "product-image";
          im.src = p.imageUrl;
          im.alt = p.name || "Produit";
          im.onerror = () => im.remove();
          card.append(im);
        }

        const h = document.createElement("h3");
        h.textContent = p.name || "Produit";

        const desc = document.createElement("p");
        desc.textContent = p.description || "";

        const price = document.createElement("p");
        price.className = "price";
        price.textContent = formatHTG(p.price);

        const cat = document.createElement("p");
        cat.className = "muted";
        cat.textContent = p.category || "";

        const detail = document.createElement("button");
        detail.textContent = "Voir les détails";

        detail.onclick = () => {
          alert(
            (p.name || "Produit") +
            "\n\n" + (p.description || "") +
            "\n\nPrix : " + formatHTG(p.price)
          );
        };

        card.append(h, desc, price, cat, detail);

        if (isAdmin) {
          const edit = document.createElement("button");
          edit.textContent = "Modifier";
          edit.onclick = () => editProduct(p);

          const del = document.createElement("button");
          del.textContent = "Supprimer";
          del.onclick = () => deleteProduct(p);

          card.append(edit, del);
        }

        c.append(card);
      });

      if (typeof filtrerProduits === "function") filtrerProduits();
    },
    e => {
      c.textContent = "Erreur : " + e.message;
    }
  );
}

async function editProduct(p) {
  if (!isAdmin) return;

  const name = prompt("Nom du produit :", p.name || "");
  if (name === null || !name.trim()) return;

  const description = prompt("Description :", p.description || "");
  if (description === null) return;

  const priceText = prompt("Prix HTG :", String(p.price ?? ""));
  if (priceText === null) return;

  const price = Number(priceText);

  if (!Number.isFinite(price) || price < 0)
    return alert("Prix invalide.");

  const imageUrl = prompt("Lien photo :", p.imageUrl || "");

  if (imageUrl === null || !validUrl(imageUrl.trim()))
    return alert("Lien photo invalide.");

  const category = prompt(
    "Catégorie (Consoles, Accessoires, PC Gaming, Jeux vidéo, Autres) :",
    p.category || "Autres"
  );

  if (category === null) return;

  try {
    await updateDoc(doc(db, "products", p.id), {
      name: name.trim(),
      description: description.trim(),
      price,
      imageUrl: imageUrl.trim(),
      category: category.trim(),
      updatedAt: serverTimestamp()
    });
  } catch (e) {
    alert("Erreur : " + e.message);
  }
}

async function deleteProduct(p) {
  if (!isAdmin || !confirm("Supprimer ce produit ?")) return;

  try {
    await deleteDoc(doc(db, "products", p.id));
  } catch (e) {
    alert("Erreur : " + e.message);
  }
}

if (el("publishProduct")) {
  el("publishProduct").onclick = async () => {
    if (!isAdmin)
      return msg("shopMessage", "Seul l'administrateur peut publier des produits.");

    const name = el("productName").value.trim();
    const description = el("productDescription").value.trim();
    const priceText = el("productPrice").value;
    const price = Number(priceText);
    const category = el("productCategory").value;
    const imageUrl = el("productImageUrl").value.trim();

    if (
      !name ||
      !description ||
      !category ||
      priceText === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return msg("shopMessage", "Remplissez correctement tous les champs.");
    }

    if (!validUrl(imageUrl))
      return msg("shopMessage", "Lien photo invalide.");

    try {
      await addDoc(collection(db, "products"), {
        name,
        description,
        price,
        category,
        imageUrl,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      for (const id of [
        "productName",
        "productDescription",
        "productPrice",
        "productImageUrl"
      ]) {
        el(id).value = "";
      }

      el("productCategory").value = "";
      msg("shopMessage", "Produit publié avec succès.");
    } catch (e) {
      msg("shopMessage", "Erreur : " + e.message);
    }
  };
}

// =====================================
// PAIEMENTS NATCASH / MONCASH
// =====================================

async function loadPaymentNumbers() {
  try {
    const s = await getDoc(doc(db, "settings", "paymentMethods"));

    if (s.exists()) {
      el("adminMonCash").value = s.data().monCash || "";
      el("adminNatCash").value = s.data().natCash || "";
    }
  } catch (e) {
    msg("adminMessage", "Erreur : " + e.message);
  }
}

async function loadPublicPaymentNumber() {
  const display = el("publicNatCash");
  if (!display) return;

  let number = "";

  try {
    const s = await getDoc(doc(db, "settings", "paymentMethods"));

    if (s.exists()) number = (s.data().natCash || "").trim();

    display.textContent =
      number || "Numéro NatCash indisponible. Contactez l'administration.";

    if (el("copyNatCash")) {
      el("copyNatCash").onclick = async () => {
        if (!number) return alert("Numéro NatCash indisponible.");

        try {
          await navigator.clipboard.writeText(number);
          alert("Numéro copié.");
        } catch (e) {
          alert("Copiez manuellement : " + number);
        }
      };
    }
  } catch (e) {
    display.textContent = "Impossible de charger le numéro NatCash.";
  }
}

if (el("savePaymentNumbers")) {
  el("savePaymentNumbers").onclick = async () => {
    if (!isAdmin)
      return msg("adminMessage", "Accès administrateur refusé.");

    const monCash = el("adminMonCash").value.trim();
    const natCash = el("adminNatCash").value.trim();

    if (!natCash)
      return msg("adminMessage", "Entrez le numéro NatCash.");

    try {
      await setDoc(doc(db, "settings", "paymentMethods"), {
        monCash,
        natCash,
        updatedAt: serverTimestamp()
      });

      msg("adminMessage", "Numéros enregistrés.");
      await loadPublicPaymentNumber();
    } catch (e) {
      msg("adminMessage", "Erreur : " + e.message);
    }
  };
}

// =====================================
// INSCRIPTION DLS LEAGUE
// =====================================

if (el("registerLeague")) {
  el("registerLeague").onclick = async () => {
    if (!currentUser)
      return msg("leagueMessage", "Connectez-vous d'abord.");

    const teamName = el("teamName").value.trim();
    const captainName = el("captainName").value.trim();
    const dlsId = el("dlsId").value.trim();
    const paymentMethod = el("paymentMethod").value;
    const payerPhone = el("payerPhone").value.trim();
    const transactionReference = el("transactionReference").value.trim();

    if (!teamName || !captainName || !dlsId || !paymentMethod)
      return msg("leagueMessage", "Veuillez remplir les champs obligatoires.");

    if (
      paymentMethod === "NatCash" &&
      (!payerPhone || !transactionReference)
    ) {
      return msg(
        "leagueMessage",
        "Entrez le numéro utilisé et la référence du transfert."
      );
    }

    try {
      await addDoc(collection(db, "leagueRegistrations"), {
        teamName,
        captainName,
        dlsId,
        paymentMethod,
        payerPhone,
        transactionReference,
        paymentStatus: paymentMethod === "NatCash" ? "declared" : "awaiting_payment",
        amount: REGISTRATION_FEE,
        userId: currentUser.uid,
        email: currentUser.email || "",
        status: "pending",
        createdAt: serverTimestamp()
      });

      for (const id of [
        "teamName",
        "captainName",
        "dlsId",
        "payerPhone",
        "transactionReference"
      ]) {
        el(id).value = "";
      }

      el("paymentMethod").value = "";

      msg(
        "leagueMessage",
        "Inscription envoyée. Le paiement sera vérifié manuellement."
      );
    } catch (e) {
      msg("leagueMessage", "Erreur : " + e.message);
    }
  };
}

// =====================================
// EKIP KI VALIDE
// =====================================

function displayApprovedTeams() {
  const c = el("approvedTeamsList");
  if (!c) return;

  safeStop(stopApprovedTeams);

  stopApprovedTeams = onSnapshot(
    collection(db, "approvedTeams"),
    s => {
      c.replaceChildren();

      if (s.empty) {
        c.textContent = "Aucune équipe validée pour le moment.";
        return;
      }

      s.forEach(d => {
        const t = d.data();
        const card = document.createElement("div");
        card.className = "card";

        const h = document.createElement("h4");
        h.textContent = t.teamName || "Équipe";

        const p = document.createElement("p");
        p.textContent = "Capitaine : " + (t.captainName || "Non précisé");

        const st = document.createElement("p");
        st.textContent = "✅ Inscription validée";

        card.append(h, p, st);
        c.append(card);
      });
    },
    e => {
      c.textContent = "Erreur : " + e.message;
    }
  );
}

function watchMyLeagueRegistration(user) {
  const area = el("joinGroupArea");
  if (!area) return;

  area.hidden = true;
  safeStop(stopMyRegistration);

  stopMyRegistration = onSnapshot(
    query(
      collection(db, "leagueRegistrations"),
      where("userId", "==", user.uid)
    ),
    s => {
      area.hidden = !s.docs.some(d => d.data().status === "approved");
    },
    e => {
      area.hidden = true;
      console.error(e);
    }
  );
}

// =====================================
// ADMIN INSCRIPTIONS DLS
// =====================================

function displayAdminRegistrations() {
  const c = el("adminRegistrations");

  if (!c || !isAdmin) return;

  safeStop(stopRegistrations);

  stopRegistrations = onSnapshot(
    collection(db, "leagueRegistrations"),
    s => {
      c.replaceChildren();

      if (s.empty) {
        c.textContent = "Aucune inscription.";
        return;
      }

      s.forEach(d => {
        const x = d.data();
        const card = document.createElement("div");
        card.className = "admin-card";

        const h = document.createElement("h4");
        h.textContent = x.teamName || "Équipe";

        const p = document.createElement("p");
        p.style.whiteSpace = "pre-line";
        p.textContent =
          "Capitaine : " + (x.captainName || "") +
          "\nDLS ID : " + (x.dlsId || "") +
          "\nPaiement : " + (x.paymentMethod || "") +
          "\nTéléphone : " + (x.payerPhone || "") +
          "\nRéférence : " + (x.transactionReference || "") +
          "\nMontant : " + formatHTG(x.amount) +
          "\nStatut : " + (x.status || "pending") +
          "\nE-mail : " + (x.email || "");

        card.append(h, p);

        if (x.status === "pending") {
          const a = document.createElement("button");
          a.textContent = "Accepter";

          a.onclick = async () => {
            if (!confirm("As-tu vérifié la réception des 500 HTG ?")) return;

            try {
              await setDoc(doc(db, "approvedTeams", d.id), {
                teamName: x.teamName || "Équipe",
                captainName: x.captainName || "",
                status: "approved",
                approvedAt: serverTimestamp()
              });

              await updateDoc(doc(db, "leagueRegistrations", d.id), {
                status: "approved",
                paymentStatus: "paid",
                reviewedAt: serverTimestamp()
              });
            } catch (e) {
              alert("Erreur : " + e.message);
            }
          };

          const r = document.createElement("button");
          r.textContent = "Refuser";

          r.onclick = async () => {
            if (!confirm("Refuser cette inscription ?")) return;

            try {
              await updateDoc(doc(db, "leagueRegistrations", d.id), {
                status: "rejected",
                reviewedAt: serverTimestamp()
              });
            } catch (e) {
              alert("Erreur : " + e.message);
            }
          };

          card.append(a, r);
        }

        c.append(card);
      });
    },
    e => {
      c.textContent = "Erreur : " + e.message;
    }
  );
}

// =====================================
// PAKÈ DLS POU KLIYAN
// =====================================

function displayDlsCustomerPackages() {
  const c = el("dlsCustomerPackages");
  if (!c) return;

  c.replaceChildren();

  const available = dlsPackages.filter(x => x.active !== false);

  if (!available.length) {
    c.textContent = "Aucun pakè DLS disponible.";
    return;
  }

  available.forEach(item => {
    const card = document.createElement("div");
    card.className = "dls-card";

    if (item.imageUrl) {
      const im = document.createElement("img");
      im.src = item.imageUrl;
      im.alt = item.name || "Pakè";
      im.onerror = () => im.remove();
      card.append(im);
    }

    const type = document.createElement("p");
    type.textContent = item.type || "DLS";

    const h = document.createElement("h3");
    h.textContent = item.name || "Pakè";

    const amount = document.createElement("p");
    amount.textContent = "Quantité : " + (item.amount || "");

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = formatHTG(item.price);

    const desc = document.createElement("p");
    desc.textContent = item.description || "";

    const b = document.createElement("button");
    b.textContent = "Voir détails et commander";
    b.onclick = () => openDlsPackage(item);

    card.append(type, h, amount, price, desc, b);
    c.append(card);
  });
}

function openDlsPackage(item) {
  selectedDlsPackage = item;

  el("dlsPackageDetails").hidden = false;
  el("dlsDetailName").textContent = item.name || "Pakè DLS";
  el("dlsDetailDescription").textContent = item.description || "";
  el("dlsDetailAmount").textContent = "Quantité : " + (item.amount || "");
  el("dlsDetailPrice").textContent = "Prix : " + formatHTG(item.price);

  const im = el("dlsDetailImage");

  if (item.imageUrl) {
    im.src = item.imageUrl;
    im.hidden = false;
  } else {
    im.hidden = true;
  }

  el("dlsBuyQuantity").value = 1;
  el("dlsChooseMessage").textContent = "";

  calculateDlsTotal();

  el("dlsPackageDetails").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

function calculateDlsTotal() {
  if (!selectedDlsPackage) return;

  let q = Math.floor(Number(el("dlsBuyQuantity").value));

  if (!Number.isFinite(q) || q < 1) q = 1;

  el("dlsBuyQuantity").value = q;

  el("dlsBuyTotal").textContent =
    "Total à payer : " + formatHTG(selectedDlsPackage.price * q);
}

if (el("dlsBuyQuantity")) {
  el("dlsBuyQuantity").oninput = calculateDlsTotal;
}

if (el("dlsChoosePackage")) {
  el("dlsChoosePackage").onclick = () => {
    if (!currentUser)
      return msg("dlsChooseMessage", "Connectez-vous pour commander.");

    if (!selectedDlsPackage) return;

    const q = Math.max(
      1,
      Math.floor(Number(el("dlsBuyQuantity").value) || 1)
    );

    const total = selectedDlsPackage.price * q;

    el("gamixOrderService").value = selectedDlsPackage.type;

    el("gamixOrderPackage").value =
      selectedDlsPackage.name + " x " + q +
      " - Total : " + formatHTG(total);

    el("gamixOrderDetails").value =
      "Pakè : " + selectedDlsPackage.name +
      "\nQuantité : " + q +
      "\nPrix unitaire : " + formatHTG(selectedDlsPackage.price) +
      "\nTotal : " + formatHTG(total);

    msg(
      "dlsChooseMessage",
      "Pakè ajouté. Ajoutez la référence NatCash puis envoyez la commande."
    );

    el("gamixOrderService").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  };
}

// =====================================
// ADMIN PAKÈ DLS
// =====================================

if (el("dlsAdminSave")) {
  el("dlsAdminSave").onclick = async () => {
    if (!isAdmin)
      return msg("dlsAdminMessage", "Accès administrateur refusé.");

    const type = el("dlsAdminType").value;
    const name = el("dlsAdminName").value.trim();
    const amount = el("dlsAdminAmount").value.trim();
    const priceText = el("dlsAdminPrice").value;
    const price = Number(priceText);
    const imageUrl = el("dlsAdminImage").value.trim();
    const description = el("dlsAdminDescription").value.trim();

    if (
      !name ||
      !amount ||
      priceText === "" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return msg("dlsAdminMessage", "Entrez un nom, une quantité et un prix valide.");
    }

    if (!validUrl(imageUrl))
      return msg("dlsAdminMessage", "Lien photo invalide.");

    try {
      await addDoc(collection(db, "dlsPackages"), {
        type,
        name,
        amount,
        price,
        imageUrl,
        description,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      for (const id of [
        "dlsAdminName",
        "dlsAdminAmount",
        "dlsAdminPrice",
        "dlsAdminImage",
        "dlsAdminDescription"
      ]) {
        el(id).value = "";
      }

      msg("dlsAdminMessage", "Pakè enregistré.");
    } catch (e) {
      msg("dlsAdminMessage", "Erreur : " + e.message);
    }
  };
}

async function editDlsPackage(item) {
  if (!isAdmin) return;

  const name = prompt("Nom du pakè :", item.name || "");
  if (name === null || !name.trim()) return;

  const amount = prompt("Quantité :", item.amount || "");
  if (amount === null || !amount.trim()) return;

  const priceText = prompt("Prix HTG :", String(item.price));

  if (priceText === null) return;

  const price = Number(priceText);

  if (!Number.isFinite(price) || price <= 0)
    return alert("Prix invalide.");

  const imageUrl = prompt("Lien photo :", item.imageUrl || "");

  if (imageUrl === null || !validUrl(imageUrl.trim()))
    return alert("Lien invalide.");

  const description = prompt("Description :", item.description || "");

  if (description === null) return;

  try {
    await updateDoc(doc(db, "dlsPackages", item.id), {
      name: name.trim(),
      amount: amount.trim(),
      price,
      imageUrl: imageUrl.trim(),
      description: description.trim(),
      updatedAt: serverTimestamp()
    });
  } catch (e) {
    alert(e.message);
  }
}

async function toggleDlsPackage(item) {
  if (!isAdmin) return;

  try {
    await updateDoc(doc(db, "dlsPackages", item.id), {
      active: item.active === false,
      updatedAt: serverTimestamp()
    });
  } catch (e) {
    alert(e.message);
  }
}

async function deleteDlsPackage(item) {
  if (!isAdmin || !confirm("Effacer ce pakè ?")) return;

  try {
    await deleteDoc(doc(db, "dlsPackages", item.id));
  } catch (e) {
    alert(e.message);
  }
}

function displayDlsAdminPackages() {
  const c = el("dlsAdminPackageList");

  if (!c || !isAdmin) return;

  c.replaceChildren();

  if (!dlsPackages.length) {
    c.textContent = "Aucun pakè enregistré.";
    return;
  }

  dlsPackages.forEach(x => {
    const card = document.createElement("div");
    card.className = "dls-card";

    const h = document.createElement("h4");
    h.textContent = x.name || "Pakè";

    const p = document.createElement("p");
    p.textContent =
      (x.type || "") + " | " +
      (x.amount || "") + " | " +
      formatHTG(x.price);

    const st = document.createElement("p");
    st.textContent = x.active === false ? "Désactivé" : "Disponible";

    const e = document.createElement("button");
    e.textContent = "Modifier";
    e.onclick = () => editDlsPackage(x);

    const t = document.createElement("button");
    t.textContent = x.active === false ? "Activer" : "Désactiver";
    t.onclick = () => toggleDlsPackage(x);

    const d = document.createElement("button");
    d.textContent = "Supprimer";
    d.onclick = () => deleteDlsPackage(x);

    card.append(h, p, st, e, t, d);
    c.append(card);
  });
}

function loadDlsPackages() {
  safeStop(stopDlsPackages);

  stopDlsPackages = onSnapshot(
    collection(db, "dlsPackages"),
    s => {
      dlsPackages = s.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      displayDlsCustomerPackages();
      displayDlsAdminPackages();
    },
    e => {
      msg("dlsCustomerPackages", "Erreur : " + e.message);
    }
  );
}

// =====================================
// KÒMAND KLIYAN
// =====================================

if (el("gamixSendOrder")) {
  el("gamixSendOrder").onclick = async () => {
    if (!currentUser)
      return msg("gamixOrderMessage", "Connectez-vous d'abord.");

    const service = el("gamixOrderService").value;
    const packageDetails = el("gamixOrderPackage").value.trim();
    const details = el("gamixOrderDetails").value.trim();
    const reference = el("gamixOrderReference").value.trim();

    if (!service || !packageDetails || !details || !reference)
      return msg("gamixOrderMessage", "Veuillez remplir tous les champs.");

    const b = el("gamixSendOrder");
    b.disabled = true;

    try {
      await addDoc(collection(db, "orders"), {
        userId: currentUser.uid,
        email: currentUser.email || "",
        service,
        packageDetails,
        details,
        transactionReference: reference,
        status: "pending",
        createdAt: serverTimestamp()
      });

      el("gamixOrderService").value = "";
      el("gamixOrderPackage").value = "";
      el("gamixOrderDetails").value = "";
      el("gamixOrderReference").value = "";

      msg(
        "gamixOrderMessage",
        "Commande envoyée. En attente de vérification."
      );
    } catch (e) {
      msg("gamixOrderMessage", "Erreur : " + e.message);
    } finally {
      b.disabled = false;
    }
  };
}

// =====================================
// MES COMMANDES
// =====================================

function loadMyOrders(user) {
  const c = el("gamixMyOrders");
  if (!c) return;

  safeStop(stopMyOrders);

  stopMyOrders = onSnapshot(
    query(
      collection(db, "orders"),
      where("userId", "==", user.uid)
    ),
    s => {
      c.replaceChildren();

      if (s.empty) {
        c.textContent = "Aucune commande pour le moment.";
        return;
      }

      s.forEach(d => {
        const x = d.data();
        const card = document.createElement("div");
        card.className = "order-card";

        const h = document.createElement("h4");
        h.textContent = x.service || "Commande";

        const p = document.createElement("p");
        p.style.whiteSpace = "pre-line";
        p.textContent =
          "Pakè : " + (x.packageDetails || "") +
          "\nDétails : " + (x.details || "");

        const st = document.createElement("p");
        st.textContent =
          x.status === "approved" ? "Commande acceptée" :
          x.status === "rejected" ? "Commande refusée" :
          "En attente de vérification";

        card.append(h, p, st);
        c.append(card);
      });
    },
    e => {
      c.textContent = "Erreur : " + e.message;
    }
  );
}

// =====================================
// ADMIN COMMANDES
// =====================================

function loadAdminOrders(user) {
  const c = el("gamixAdminOrders");

  if (!c || !user || user.uid !== ADMIN_UID) return;

  safeStop(stopAdminOrders);

  stopAdminOrders = onSnapshot(
    collection(db, "orders"),
    s => {
      c.replaceChildren();

      if (s.empty) {
        c.textContent = "Aucune commande reçue.";
        return;
      }

      s.forEach(d => {
        const x = d.data();
        const card = document.createElement("div");
        card.className = "order-card";

        const h = document.createElement("h4");
        h.textContent = x.service || "Commande";

        const p = document.createElement("p");
        p.style.whiteSpace = "pre-line";
        p.textContent =
          "Client : " + (x.email || "") +
          "\nPakè : " + (x.packageDetails || "") +
          "\nDétails : " + (x.details || "") +
          "\nRéférence NatCash : " + (x.transactionReference || "") +
          "\nStatut : " + (x.status || "pending");

        card.append(h, p);

        if (x.status === "pending") {
          const a = document.createElement("button");
          a.textContent = "Accepter";

          a.onclick = async () => {
            if (!confirm("Paiement vérifié et commande traitée ?")) return;

            try {
              await updateDoc(doc(db, "orders", d.id), {
                status: "approved",
                reviewedAt: serverTimestamp()
              });
            } catch (e) {
              alert(e.message);
            }
          };

          const r = document.createElement("button");
          r.textContent = "Refuser";

          r.onclick = async () => {
            if (!confirm("Refuser cette commande ?")) return;

            try {
              await updateDoc(doc(db, "orders", d.id), {
                status: "rejected",
                reviewedAt: serverTimestamp()
              });
            } catch (e) {
              alert(e.message);
            }
          };

          card.append(a, r);
        }

        c.append(card);
      });
    },
    e => {
      c.textContent = "Erreur : " + e.message;
    }
  );
}

// =====================================
// ADMIN CLIENTS ET VENDEURS
// =====================================

function loadAdminUsers() {
  const c = el("adminUsersList");

  if (!c || !isAdmin) return;

  safeStop(stopUsers);

  stopUsers = onSnapshot(
    collection(db, "users"),
    s => {
      c.replaceChildren();

      if (s.empty) {
        c.textContent = "Aucun compte.";
        return;
      }

      s.forEach(d => {
        const u = d.data();
        const card = document.createElement("div");
        card.className = "admin-card";

        const title = document.createElement("strong");
        title.textContent =
          (u.name || "Client") + " — " + (u.email || "");

        const role = document.createElement("p");
        role.textContent = "Rôle actuel : " + (u.role || "buyer");

        const select = document.createElement("select");

        [["buyer", "Client"], ["seller", "Vendeur"]].forEach(([v, t]) => {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = t;
          select.append(o);
        });

        select.value = u.role === "seller" ? "seller" : "buyer";

        const b = document.createElement("button");
        b.textContent = "Enregistrer le rôle";

        b.onclick = async () => {
          if (d.id === ADMIN_UID)
            return alert("Le rôle administrateur principal ne peut pas être modifié ici.");

          try {
            await updateDoc(doc(db, "users", d.id), {
              role: select.value,
              roleUpdatedAt: serverTimestamp()
            });

            alert("Rôle mis à jour.");
          } catch (e) {
            alert("Erreur : " + e.message);
          }
        };

        card.append(title, role, select, b);
        c.append(card);
      });
    },
    e => {
      c.textContent = "Erreur : " + e.message;
    }
  );
}

// =====================================
// AUTHENTIFICATION ET CHARGEMENT
// =====================================

onAuthStateChanged(auth, async user => {
  currentUser = user;
  currentRole = null;
  isAdmin = !!user && user.uid === ADMIN_UID;

  [
    stopProducts,
    stopRegistrations,
    stopMyRegistration,
    stopMyOrders,
    stopAdminOrders,
    stopDlsPackages,
    stopUsers
  ].forEach(safeStop);

  stopProducts = null;
  stopRegistrations = null;
  stopMyRegistration = null;
  stopMyOrders = null;
  stopAdminOrders = null;
  stopDlsPackages = null;
  stopUsers = null;

  if (el("auth-form"))
    el("auth-form").classList.toggle("hidden", !!user);

  if (el("user-panel"))
    el("user-panel").classList.toggle("hidden", !user);

  if (el("admin-area"))
    el("admin-area").classList.toggle("hidden", !isAdmin);

  if (user) {
    if (el("welcome")) {
      el("welcome").textContent =
        "Bienvenue " + (user.displayName || user.email || "");
    }

    try {
      const profile = await getDoc(doc(db, "users", user.uid));

      if (profile.exists()) {
        currentRole = profile.data().role || "buyer";
      } else if (isAdmin) {
        await setDoc(
          doc(db, "users", user.uid),
          {
            name: user.displayName || "Administrateur",
            email: user.email || "",
            role: "admin",
            createdAt: serverTimestamp()
          },
          { merge: true }
        );

        currentRole = "admin";
      }

      await loadPublicPaymentNumber();

      watchMyLeagueRegistration(user);
      loadMyOrders(user);
      loadDlsPackages();

      if (isAdmin) {
        await loadPaymentNumbers();
        await loadSiteAppearance();

        displayAdminRegistrations();
        loadAdminOrders(user);
        displayDlsAdminPackages();
        loadAdminUsers();
      }
    } catch (e) {
      msg("accountMessage", "Erreur de chargement : " + e.message);
      console.error("Erreur Firebase :", e);
    }
  } else {
    if (el("joinGroupArea")) el("joinGroupArea").hidden = true;

    if (el("approvedTeamsList"))
      el("approvedTeamsList").textContent =
        "Connectez-vous pour voir les informations.";

    if (el("gamixMyOrders"))
      el("gamixMyOrders").textContent =
        "Connectez-vous pour voir vos commandes.";

    if (el("dlsCustomerPackages"))
      el("dlsCustomerPackages").textContent =
        "Connectez-vous pour voir les paquets.";

    if (el("adminRegistrations"))
      el("adminRegistrations").textContent = "";

    if (el("adminUsersList"))
      el("adminUsersList").textContent = "";
  }

  displayProducts();
  displayApprovedTeams();
});

loadSiteAppearance();
