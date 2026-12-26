import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// ========================================
// CONFIGURATION GAMIX
// ========================================

const ADMIN_UID = "ZVRrZbwYkVZuRlmdbQie2iCktZQ2";
const REGISTRATION_FEE = 500;

const WHATSAPP_GROUP =
  "https://chat.whatsapp.com/HDxJpIeNa082ulFRcn0VN6?s=sh&p=a&iam=2";

let currentUser = null;
let currentUserData = null;
let selectedDlsPackage = null;

let stopProducts = null;
let stopDlsPackages = null;
let stopApprovedTeams = null;
let stopPaymentSettings = null;
let stopMyOrders = null;
let stopAdminUsers = null;
let stopAdminOrders = null;
let stopAdminRegistrations = null;
let stopMonthlyWinners = null;
let stopAdminProducts = null;

let allAdminOrders = [];
let allAdminUsers = [];
let monthlyTopCalculated = [];

// ========================================
// OUTILS
// ========================================

function el(id) {
  return document.getElementById(id);
}

function message(id, text, type = "") {
  const element = el(id);
  if (!element) return;

  element.textContent = text;
  element.className = "message " + type;
}

function value(id) {
  return el(id)?.value?.trim() || "";
}

function formatHTG(amount) {
  return Number(amount || 0).toLocaleString("fr-FR") + " HTG";
}

function isAdmin() {
  return currentUser?.uid === ADMIN_UID;
}

function validUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function show(element, visible = true) {
  if (!element) return;
  element.classList.toggle("hidden", !visible);
}

function makeElement(tag, text = "") {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  return element;
}

function makeButton(text, callback) {
  const button = makeElement("button", text);
  button.type = "button";
  button.addEventListener("click", callback);
  return button;
}

function getDateText(data, field = "createdAt") {
  const dateValue = data?.[field];

  if (dateValue?.toDate) {
    return dateValue.toDate().toLocaleString("fr-FR");
  }

  return "";
}

function getTimestampDate(timestamp) {
  if (!timestamp) return null;
  if (timestamp.toDate) return timestamp.toDate();
  if (timestamp instanceof Date) return timestamp;
  return null;
}

function stopListener(name) {
  const stops = {
    products: () => {
      if (stopProducts) stopProducts();
      stopProducts = null;
    },
    packages: () => {
      if (stopDlsPackages) stopDlsPackages();
      stopDlsPackages = null;
    },
    teams: () => {
      if (stopApprovedTeams) stopApprovedTeams();
      stopApprovedTeams = null;
    },
    payments: () => {
      if (stopPaymentSettings) stopPaymentSettings();
      stopPaymentSettings = null;
    },
    orders: () => {
      if (stopMyOrders) stopMyOrders();
      stopMyOrders = null;
    },
    users: () => {
      if (stopAdminUsers) stopAdminUsers();
      stopAdminUsers = null;
    },
    adminOrders: () => {
      if (stopAdminOrders) stopAdminOrders();
      stopAdminOrders = null;
    },
    registrations: () => {
      if (stopAdminRegistrations) stopAdminRegistrations();
      stopAdminRegistrations = null;
    },
    winners: () => {
      if (stopMonthlyWinners) stopMonthlyWinners();
      stopMonthlyWinners = null;
    },
    adminProducts: () => {
      if (stopAdminProducts) stopAdminProducts();
      stopAdminProducts = null;
    }
  };

  if (stops[name]) stops[name]();
}

function clearPrivateListeners() {
  [
    "orders",
    "users",
    "adminOrders",
    "registrations",
    "adminProducts"
  ].forEach(stopListener);

  allAdminOrders = [];
  allAdminUsers = [];

  // Gagnants mensuels yo rete piblik.
}

// ========================================
// ID JOUEUR SELON LE JEU
// ========================================

function getGameIdLabel(service) {
  const selected = (service || "").toLowerCase();

  if (selected.includes("dls") || selected.includes("dream league")) {
    return "ID joueur DLS *";
  }
  if (selected.includes("free fire")) {
    return "Player ID Free Fire *";
  }
  if (selected.includes("fc mobile")) {
    return "UID FC Mobile *";
  }
  if (selected.includes("efootball")) {
    return "User ID eFootball *";
  }
  if (selected.includes("pubg")) {
    return "Player ID PUBG Mobile *";
  }
  if (
    selected.includes("call of duty") ||
    selected.includes("cod mobile")
  ) {
    return "UID Call of Duty Mobile *";
  }
  if (selected.includes("autre jeu")) {
    return "ID joueur *";
  }

  return "";
}

function updatePlayerIdField() {
  const service = value("gamixOrderPackage");
  const label = getGameIdLabel(service);
  const field = el("gamixPlayerIdField");
  const input = el("gamixPlayerId");
  const labelElement = el("gamixPlayerIdLabel");

  if (!field || !input) return;

  if (label) {
    show(field, true);
    if (labelElement) labelElement.textContent = label;
    input.required = true;
  } else {
    show(field, false);
    input.required = false;
    input.value = "";
  }
}

el("gamixOrderPackage")?.addEventListener(
  "change",
  updatePlayerIdField
);

// ========================================
// MOT DE PASSE : AFFICHER / CACHER
// ========================================

el("showPassword")?.addEventListener("change", event => {
  if (el("password")) {
    el("password").type = event.target.checked ? "text" : "password";
  }
});

el("showLoginPassword")?.addEventListener("change", event => {
  if (el("loginPassword")) {
    el("loginPassword").type =
      event.target.checked ? "text" : "password";
  }
});

// ========================================
// INSCRIPTION CLIENT
// ========================================

el("register")?.addEventListener("click", async () => {
  const name = value("fullName");
  const email = value("email");
  const password = value("password");

  if (!name || !email || !password) {
    message("accountMessage", "Veuillez remplir tous les champs.", "error");
    return;
  }

  if (password.length < 6) {
    message(
      "accountMessage",
      "Le mot de passe doit contenir au moins 6 caractères.",
      "error"
    );
    return;
  }

  try {
    message("accountMessage", "Création du compte...");

    const result = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    await setDoc(doc(db, "users", result.user.uid), {
      name,
      email,
      role: "buyer",
      createdAt: serverTimestamp()
    });

    message("accountMessage", "Compte créé avec succès !", "success");
  } catch (error) {
    console.error(error);
    message("accountMessage", error.message, "error");
  }
});

// ========================================
// CONNEXION
// ========================================

el("login")?.addEventListener("click", async () => {
  const email = value("loginEmail");
  const password = value("loginPassword");

  if (!email || !password) {
    message(
      "accountMessage",
      "Entrez votre email et votre mot de passe.",
      "error"
    );
    return;
  }

  try {
    message("accountMessage", "Connexion en cours...");

    await signInWithEmailAndPassword(auth, email, password);

    message("accountMessage", "Connexion réussie.", "success");
  } catch (error) {
    console.error(error);
    message(
      "accountMessage",
      "Connexion impossible : " + error.message,
      "error"
    );
  }
});

// ========================================
// MOT DE PASSE OUBLIÉ
// ========================================

el("reset")?.addEventListener("click", async () => {
  const email = value("loginEmail") || value("email");

  if (!email) {
    message(
      "accountMessage",
      "Entrez votre email pour recevoir le lien.",
      "error"
    );
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    message(
      "accountMessage",
      "Lien de réinitialisation envoyé par email.",
      "success"
    );
  } catch (error) {
    console.error(error);
    message("accountMessage", error.message, "error");
  }
});

// ========================================
// DÉCONNEXION
// ========================================

el("logout")?.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    alert("Erreur lors de la déconnexion.");
  }
});

// ========================================
// APPARENCE DU SITE
// ========================================

async function loadSiteAppearance() {
  try {
    const reference = doc(db, "settings", "siteAppearance");
    const result = await getDoc(reference);

    if (!result.exists()) return;

    const settings = result.data();

    if (settings.bgColor) {
      document.documentElement.style.setProperty("--bg", settings.bgColor);
    }
    if (settings.cardColor) {
      document.documentElement.style.setProperty("--card", settings.cardColor);
    }
    if (settings.buttonColor) {
      document.documentElement.style.setProperty("--blue", settings.buttonColor);
    }
    if (settings.textColor) {
      document.documentElement.style.setProperty("--text", settings.textColor);
    }

    if (settings.logoUrl && validUrl(settings.logoUrl)) {
      const area = el("siteLogoArea");
      if (area) {
        const image = makeElement("img");
        image.src = settings.logoUrl;
        image.alt = "Logo GAMIX";
        image.style.maxWidth = "180px";
        image.style.maxHeight = "100px";
        area.replaceChildren(image);
      }
    }

    if (el("siteLogoUrl")) el("siteLogoUrl").value = settings.logoUrl || "";
    if (el("siteBgColor")) el("siteBgColor").value = settings.bgColor || "#07152f";
    if (el("siteCardColor")) el("siteCardColor").value = settings.cardColor || "#102448";
    if (el("siteButtonColor")) el("siteButtonColor").value = settings.buttonColor || "#1677ff";
    if (el("siteTextColor")) el("siteTextColor").value = settings.textColor || "#f4f7ff";
  } catch (error) {
    console.error("Erreur apparence :", error);
  }
}

el("saveSiteAppearance")?.addEventListener("click", async () => {
  if (!isAdmin()) return;

  const logoUrl = value("siteLogoUrl");

  if (logoUrl && !validUrl(logoUrl)) {
    message(
      "siteAppearanceMessage",
      "L'adresse du logo doit commencer par https://",
      "error"
    );
    return;
  }

  try {
    await setDoc(doc(db, "settings", "siteAppearance"), {
      logoUrl,
      bgColor: value("siteBgColor"),
      cardColor: value("siteCardColor"),
      buttonColor: value("siteButtonColor"),
      textColor: value("siteTextColor")
    });

    await loadSiteAppearance();
    message("siteAppearanceMessage", "Apparence enregistrée.", "success");
  } catch (error) {
    console.error(error);
    message("siteAppearanceMessage", error.message, "error");
  }
});

// ========================================
// NUMÉROS DE PAIEMENT
// ========================================

function loadPaymentSettings() {
  stopListener("payments");

  stopPaymentSettings = onSnapshot(
    doc(db, "settings", "paymentMethods"),
    snapshot => {
      const data = snapshot.exists() ? snapshot.data() : {};

      if (el("publicNatCash")) {
        el("publicNatCash").textContent = data.natcash || "Non disponible";
      }
      if (el("adminNatCash")) {
        el("adminNatCash").value = data.natcash || "";
      }
      if (el("adminMonCash")) {
        el("adminMonCash").value = data.moncash || "";
      }
    },
    error => console.error("Erreur paiement :", error)
  );
}

el("copyNatCash")?.addEventListener("click", async () => {
  const number = el("publicNatCash")?.textContent || "";

  if (!number || number === "Non disponible") {
    alert("Le numéro NatCash n'est pas disponible.");
    return;
  }

  try {
    await navigator.clipboard.writeText(number);
    alert("Numéro NatCash copié.");
  } catch {
    alert("Impossible de copier le numéro.");
  }
});

el("savePaymentNumbers")?.addEventListener("click", async () => {
  if (!isAdmin()) return;

  try {
    await setDoc(doc(db, "settings", "paymentMethods"), {
      natcash: value("adminNatCash"),
      moncash: value("adminMonCash")
    });

    message("adminMessage", "Numéros enregistrés.", "success");
  } catch (error) {
    console.error(error);
    message("adminMessage", error.message, "error");
  }
});

// ========================================
// BOUTIQUE : AFFICHER LES PRODUITS
// ========================================

function displayProducts() {
  stopListener("products");

  stopProducts = onSnapshot(
    collection(db, "products"),
    snapshot => {
      const container = el("publishedProducts");
      if (!container) return;

      container.replaceChildren();

      const products = snapshot.docs
        .map(item => ({ id: item.id, ...item.data() }))
        .filter(product => product.active !== false);

      if (!products.length) {
        container.append(
          makeElement("p", "Aucun produit disponible pour le moment.")
        );
        return;
      }

      products.forEach(product => {
        const card = makeElement("div");
        card.className = "card";
        card.dataset.category = product.category || "";

        if (product.imageUrl && validUrl(product.imageUrl)) {
          const image = makeElement("img");
          image.src = product.imageUrl;
          image.alt = product.name || "Produit GAMIX";
          image.loading = "lazy";
          card.append(image);
        }

        card.append(makeElement("h3", product.name || "Produit"));
        card.append(makeElement("p", product.description || ""));
        card.append(makeElement("p", formatHTG(product.price)));
        card.append(makeElement("span", product.category || "Autres"));

        card.append(
          makeButton("Voir les détails", () => showProductDetails(product))
        );

        container.append(card);
      });

      if (typeof window.filtrerProduits === "function") {
        window.filtrerProduits();
      }
    },
    error => {
      console.error(error);
      message("shopMessage", "Impossible de charger les produits.", "error");
    }
  );
}

function showProductDetails(product) {
  const panel = el("productDetails");
  if (!panel) return;

  if (el("productDetailName")) {
    el("productDetailName").textContent = product.name || "Produit";
  }
  if (el("productDetailDescription")) {
    el("productDetailDescription").textContent = product.description || "";
  }
  if (el("productDetailPrice")) {
    el("productDetailPrice").textContent = formatHTG(product.price);
  }

  const gallery = el("productDetailGallery");
  if (gallery) {
    gallery.replaceChildren();

    const photos = [];
    if (product.imageUrl) photos.push(product.imageUrl);
    if (Array.isArray(product.images)) photos.push(...product.images);

    photos.filter(validUrl).forEach(url => {
      const image = makeElement("img");
      image.src = url;
      image.alt = product.name || "Photo produit";
      gallery.append(image);
    });
  }

  show(panel);
  panel.scrollIntoView({ behavior: "smooth" });
}

// ========================================
// ADMIN : PUBLIER UN PRODUIT
// ========================================

el("publishProduct")?.addEventListener("click", async () => {
  if (!isAdmin()) return;

  const name = value("productName");
  const description = value("productDescription");
  const price = Number(value("productPrice"));
  const category = value("productCategory");
  const imageUrl = value("productImageUrl");

  if (!name || !description || !Number.isFinite(price) || price < 0) {
    message(
      "shopMessage",
      "Remplissez correctement le nom, la description et le prix.",
      "error"
    );
    return;
  }

  if (imageUrl && !validUrl(imageUrl)) {
    message(
      "shopMessage",
      "La photo doit avoir une adresse HTTPS valide.",
      "error"
    );
    return;
  }

  try {
    await addDoc(collection(db, "products"), {
      name,
      description,
      price,
      category,
      imageUrl,
      images: imageUrl ? [imageUrl] : [],
      active: true,
      createdAt: serverTimestamp()
    });

    el("productName").value = "";
    el("productDescription").value = "";
    el("productPrice").value = "";
    el("productImageUrl").value = "";

    message("shopMessage", "Produit publié avec succès.", "success");
  } catch (error) {
    console.error(error);
    message("shopMessage", error.message, "error");
  }
});
// ========================================
// ADMIN : GESTION DES PRODUITS
// ========================================

function loadAdminProducts() {
  if (!isAdmin()) return;

  stopListener("adminProducts");

  stopAdminProducts = onSnapshot(
    collection(db, "products"),
    snapshot => {
      const container = el("adminProductsList");
      if (!container) return;

      container.replaceChildren();

      snapshot.forEach(item => {
        const product = item.data();
        const row = makeElement("div");
        row.className = "panel";

        row.append(makeElement("strong", product.name || "Produit"));
        row.append(makeElement("p", formatHTG(product.price)));

        row.append(makeButton("Modifier", async () => {
          const newName = prompt("Nom du produit :", product.name || "");
          if (newName === null || !newName.trim()) return;

          const newPrice = prompt("Prix en HTG :", product.price || 0);
          if (newPrice === null || !Number.isFinite(Number(newPrice))) return;

          try {
            await updateDoc(doc(db, "products", item.id), {
              name: newName.trim(),
              price: Number(newPrice)
            });
          } catch (error) {
            alert(error.message);
          }
        }));

        row.append(
          makeButton(
            product.active === false ? "Activer" : "Désactiver",
            async () => {
              try {
                await updateDoc(doc(db, "products", item.id), {
                  active: product.active === false
                });
              } catch (error) {
                alert(error.message);
              }
            }
          )
        );

        row.append(makeButton("Supprimer", async () => {
          if (!confirm("Supprimer ce produit ?")) return;

          try {
            await deleteDoc(doc(db, "products", item.id));
          } catch (error) {
            alert(error.message);
          }
        }));

        container.append(row);
      });
    },
    error => console.error("Produits admin :", error)
  );
}

// ========================================
// DLS : CHARGER LES OFFRES PUBLIQUES
// ========================================

function loadDlsPackages() {
  stopListener("packages");

  stopDlsPackages = onSnapshot(
    collection(db, "dlsPackages"),
    snapshot => {
      const container = el("dlsCustomerPackages");
      const adminContainer = el("dlsAdminPackageList");

      if (container) container.replaceChildren();
      if (adminContainer) adminContainer.replaceChildren();

      const packages = snapshot.docs
        .map(item => ({ id: item.id, ...item.data() }))
        .filter(item => item.active !== false);

      if (container && !packages.length) {
        container.append(makeElement("p", "Aucune offre DLS disponible."));
      }

      packages.forEach(pack => {
        if (!container) return;

        const card = makeElement("div");
        card.className = "card";

        if (pack.imageUrl && validUrl(pack.imageUrl)) {
          const image = makeElement("img");
          image.src = pack.imageUrl;
          image.alt = pack.name || "Offre DLS";
          card.append(image);
        }

        card.append(makeElement("span", pack.type || "DLS"));
        card.append(makeElement("h3", pack.name || "Offre DLS"));
        card.append(makeElement("p", pack.description || ""));
        card.append(makeElement("p", pack.amount || ""));
        card.append(makeElement("p", formatHTG(pack.price)));

        card.append(
          makeButton("Voir les détails", () => showDlsDetails(pack))
        );

        container.append(card);
      });

      if (isAdmin() && adminContainer) {
        snapshot.forEach(item => {
          const pack = item.data();
          const row = makeElement("div");
          row.className = "panel";

          row.append(makeElement("strong", pack.name || "Offre"));
          row.append(makeElement("p", formatHTG(pack.price)));

          row.append(makeButton("Modifier", async () => {
            const newName = prompt("Nom :", pack.name || "");
            if (newName === null || !newName.trim()) return;

            const newPrice = prompt("Prix HTG :", pack.price || 0);
            if (newPrice === null || !Number.isFinite(Number(newPrice))) return;

            try {
              await updateDoc(doc(db, "dlsPackages", item.id), {
                name: newName.trim(),
                price: Number(newPrice)
              });
            } catch (error) {
              alert(error.message);
            }
          }));

          row.append(makeButton("Désactiver / Activer", async () => {
            try {
              await updateDoc(doc(db, "dlsPackages", item.id), {
                active: pack.active === false
              });
            } catch (error) {
              alert(error.message);
            }
          }));

          row.append(makeButton("Supprimer", async () => {
            if (!confirm("Supprimer cette offre ?")) return;

            try {
              await deleteDoc(doc(db, "dlsPackages", item.id));
            } catch (error) {
              alert(error.message);
            }
          }));

          adminContainer.append(row);
        });
      }
    },
    error => console.error("Erreur DLS :", error)
  );
}

// ========================================
// DLS : DÉTAILS ET CALCUL AUTOMATIQUE
// ========================================

function showDlsDetails(pack) {
  selectedDlsPackage = pack;

  if (el("dlsDetailImage")) {
    el("dlsDetailImage").src =
      pack.imageUrl && validUrl(pack.imageUrl) ? pack.imageUrl : "";
  }

  if (el("dlsDetailName")) el("dlsDetailName").textContent = pack.name || "";
  if (el("dlsDetailDescription")) {
    el("dlsDetailDescription").textContent = pack.description || "";
  }
  if (el("dlsDetailAmount")) {
    el("dlsDetailAmount").textContent = pack.amount || "";
  }
  if (el("dlsDetailPrice")) {
    el("dlsDetailPrice").textContent = formatHTG(pack.price);
  }

  if (el("dlsBuyQuantity")) el("dlsBuyQuantity").value = "1";

  updateDlsTotal();

  show(el("dlsPackageDetails"));
  el("dlsPackageDetails")?.scrollIntoView({ behavior: "smooth" });
}

function updateDlsTotal() {
  if (!selectedDlsPackage) return;

  const quantity = Math.max(1, Number(value("dlsBuyQuantity")) || 1);
  const total = Number(selectedDlsPackage.price || 0) * quantity;

  if (el("dlsBuyTotal")) {
    el("dlsBuyTotal").textContent = formatHTG(total);
  }
}

el("dlsBuyQuantity")?.addEventListener("input", updateDlsTotal);

el("dlsChoosePackage")?.addEventListener("click", () => {
  if (!selectedDlsPackage) return;

  if (!currentUser) {
    message("dlsChooseMessage", "Connectez-vous avant de commander.", "error");
    el("compte")?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  const quantity = Math.max(1, Number(value("dlsBuyQuantity")) || 1);
  const type = (selectedDlsPackage.type || "").toLowerCase();

  let selectValue = "DLS Coins";

  if (type.includes("diamond")) {
    selectValue = "DLS Diamonds";
  }

  if (type.includes("season") || type.includes("pass")) {
    selectValue = "DLS Season Pass";
  }

  if (el("gamixOrderPackage")) {
    el("gamixOrderPackage").value = selectValue;
  }

  if (el("gamixOrderDetails")) {
    el("gamixOrderDetails").value =
      "Offre : " + selectedDlsPackage.name +
      "\nType : " + selectedDlsPackage.type +
      "\nQuantité : " + quantity +
      "\nPrix unitaire : " + formatHTG(selectedDlsPackage.price) +
      "\nTotal : " +
      formatHTG(Number(selectedDlsPackage.price) * quantity);
  }

  updatePlayerIdField();

  message(
    "dlsChooseMessage",
    "Offre sélectionnée. Envoyez votre commande ci-dessous.",
    "success"
  );

  el("commande")?.scrollIntoView({ behavior: "smooth" });
});

// ========================================
// ADMIN : AJOUTER UNE OFFRE DLS
// ========================================

el("dlsAdminSave")?.addEventListener("click", async () => {
  if (!isAdmin()) return;

  const type = value("dlsAdminType");
  const name = value("dlsAdminName");
  const amount = value("dlsAdminAmount");
  const price = Number(value("dlsAdminPrice"));
  const imageUrl = value("dlsAdminImage");
  const description = value("dlsAdminDescription");

  if (!name || !amount || !Number.isFinite(price) || price < 0) {
    message(
      "dlsAdminMessage",
      "Remplissez tous les champs nécessaires.",
      "error"
    );
    return;
  }

  if (imageUrl && !validUrl(imageUrl)) {
    message(
      "dlsAdminMessage",
      "L'image doit avoir une adresse HTTPS valide.",
      "error"
    );
    return;
  }

  try {
    await addDoc(collection(db, "dlsPackages"), {
      type,
      name,
      amount,
      price,
      imageUrl,
      description,
      active: true,
      createdAt: serverTimestamp()
    });

    el("dlsAdminName").value = "";
    el("dlsAdminAmount").value = "";
    el("dlsAdminPrice").value = "";
    el("dlsAdminImage").value = "";
    el("dlsAdminDescription").value = "";

    message("dlsAdminMessage", "Offre DLS enregistrée.", "success");
  } catch (error) {
    console.error(error);
    message("dlsAdminMessage", error.message, "error");
  }
});

// ========================================
// COMMANDES CLIENTS
// ========================================

el("gamixSendOrder")?.addEventListener("click", async () => {
  if (!currentUser) {
    message("gamixOrderMessage", "Connectez-vous avant de commander.", "error");
    el("compte")?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  const service = value("gamixOrderPackage");
  const details = value("gamixOrderDetails");
  const transactionReference = value("gamixOrderReference");
  const playerId = value("gamixPlayerId");
  const playerIdLabel = getGameIdLabel(service);

  if (!service || !details) {
    message(
      "gamixOrderMessage",
      "Choisissez un service et écrivez les détails.",
      "error"
    );
    return;
  }

  if (playerIdLabel && !playerId) {
    message(
      "gamixOrderMessage",
      "Entrez votre ID joueur / UID pour ce jeu.",
      "error"
    );
    el("gamixPlayerId")?.focus();
    return;
  }

  try {
    message("gamixOrderMessage", "Envoi de votre commande...");

    await addDoc(collection(db, "orders"), {
      userId: currentUser.uid,
      email: currentUser.email || "",
      customerName: currentUserData?.name || "",
      service,
      packageDetails: service,
      details,
      playerId: playerIdLabel ? playerId : "",
      transactionReference,
      status: "pending",
      createdAt: serverTimestamp()
    });

    if (el("gamixOrderDetails")) el("gamixOrderDetails").value = "";
    if (el("gamixOrderReference")) el("gamixOrderReference").value = "";
    if (el("gamixPlayerId")) el("gamixPlayerId").value = "";

    message(
      "gamixOrderMessage",
      "Commande envoyée. Patientez pendant la vérification par GAMIX.",
      "success"
    );
  } catch (error) {
    console.error(error);
    message("gamixOrderMessage", error.message, "error");
  }
});

// ========================================
// MES COMMANDES : CHAQUE CLIENT VOIT LES SIENNES
// ========================================

function loadMyOrders() {
  if (!currentUser) return;

  stopListener("orders");

  const ordersQuery = query(
    collection(db, "orders"),
    where("userId", "==", currentUser.uid)
  );

  stopMyOrders = onSnapshot(
    ordersQuery,
    snapshot => {
      const container = el("gamixMyOrders");
      if (!container) return;

      container.replaceChildren();

      const orders = snapshot.docs
        .map(item => ({ id: item.id, ...item.data() }))
        .sort((a, b) => {
          const dateA = getTimestampDate(a.createdAt)?.getTime() || 0;
          const dateB = getTimestampDate(b.createdAt)?.getTime() || 0;
          return dateB - dateA;
        });

      if (!orders.length) {
        container.append(
          makeElement("p", "Vous n'avez pas encore de commande.")
        );
        return;
      }

      orders.forEach(order => {
        const card = makeElement("div");
        card.className = "panel";

        card.append(makeElement("strong", order.service || "Commande"));

        if (order.playerId) {
          card.append(makeElement("p", "ID joueur : " + order.playerId));
        }

        card.append(makeElement("p", order.details || ""));
        card.append(
          makeElement("p", "Statut : " + (order.status || "pending"))
        );
        card.append(makeElement("p", getDateText(order)));

        container.append(card);
      });
    },
    error => {
      console.error("Mes commandes :", error);
      message(
        "gamixOrderMessage",
        "Impossible de charger vos commandes. Vérifiez les règles Firestore.",
        "error"
      );
    }
  );
}

// ========================================
// ADMIN : COMMANDES
// ========================================

function loadAdminOrders() {
  if (!isAdmin()) return;

  stopListener("adminOrders");

  stopAdminOrders = onSnapshot(
    collection(db, "orders"),
    snapshot => {
      allAdminOrders = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }));

      renderAdminOrders();
      renderMonthlyTopPreview();
    },
    error => console.error("Commandes admin :", error)
  );
}

function renderAdminOrders() {
  const container = el("gamixAdminOrders");
  if (!container) return;

  container.replaceChildren();

  if (!allAdminOrders.length) {
    container.append(makeElement("p", "Aucune commande."));
    return;
  }

  const orders = [...allAdminOrders].sort((a, b) => {
    const dateA = getTimestampDate(a.createdAt)?.getTime() || 0;
    const dateB = getTimestampDate(b.createdAt)?.getTime() || 0;
    return dateB - dateA;
  });

  orders.forEach(order => {
    const card = makeElement("div");
    card.className = "panel";

    card.append(makeElement("strong", order.service || "Commande"));
    card.append(
      makeElement(
        "p",
        "Client : " + (order.customerName || order.email || order.userId || "")
      )
    );

    if (order.playerId) {
      card.append(makeElement("p", "ID joueur : " + order.playerId));
    }

    card.append(makeElement("p", order.details || ""));
    card.append(
      makeElement(
        "p",
        "Référence : " + (order.transactionReference || "Aucune")
      )
    );
    card.append(
      makeElement("p", "Statut : " + (order.status || "pending"))
    );
    card.append(makeElement("p", "Date : " + getDateText(order)));

    if (order.status !== "approved") {
      card.append(makeButton("Valider comme réussi", async () => {
        try {
          await updateDoc(doc(db, "orders", order.id), {
            status: "approved",
            approvedAt: serverTimestamp()
          });
          alert("Commande validée. Elle pourra compter pour le TOP 2.");
        } catch (error) {
          alert(error.message);
        }
      }));
    }

    if (order.status !== "rejected") {
      card.append(makeButton("Refuser", async () => {
        try {
          await updateDoc(doc(db, "orders", order.id), {
            status: "rejected"
          });
        } catch (error) {
          alert(error.message);
        }
      }));
    }

    container.append(card);
  });
}
// ========================================
// TOP 2 MENSUEL : OUTILS
// ========================================

function getCurrentMonthValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function getSelectedContestMonth() {
  return value("contestMonth") || getCurrentMonthValue();
}

function getOrderApprovalMonth(order) {
  const approvedDate = getTimestampDate(order.approvedAt);
  if (!approvedDate) return null;

  const year = approvedDate.getFullYear();
  const month = String(approvedDate.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function getCustomerDisplayName(userId, order) {
  const foundUser = allAdminUsers.find(user => user.id === userId);

  return (
    foundUser?.name ||
    order.customerName ||
    order.email ||
    "Client GAMIX"
  );
}

function calculateMonthlyTop() {
  if (!isAdmin()) return [];

  const selectedMonth = getSelectedContestMonth();
  const counts = new Map();

  allAdminOrders.forEach(order => {
    if (order.status !== "approved") return;
    if (getOrderApprovalMonth(order) !== selectedMonth) return;
    if (!order.userId) return;

    const previous = counts.get(order.userId) || {
      userId: order.userId,
      displayName: getCustomerDisplayName(order.userId, order),
      successfulOrders: 0
    };

    previous.successfulOrders += 1;
    counts.set(order.userId, previous);
  });

  return [...counts.values()]
    .sort((a, b) => {
      if (b.successfulOrders !== a.successfulOrders) {
        return b.successfulOrders - a.successfulOrders;
      }
      return a.displayName.localeCompare(b.displayName);
    })
    .slice(0, 2);
}

function renderMonthlyTopPreview() {
  const container = el("monthlyTopResults");
  if (!container || !isAdmin()) return;

  if (!allAdminOrders.length) {
    container.textContent = "Aucune commande à compter pour le moment.";
    return;
  }

  if (!monthlyTopCalculated.length) {
    container.textContent =
      "Choisissez un mois puis cliquez sur Calculer le TOP 2.";
  }
}

function fillWinnerFields(top) {
  const first = top[0];
  const second = top[1];

  if (el("winner1Name")) {
    el("winner1Name").value = first?.displayName || "";
  }
  if (el("winner1Orders")) {
    el("winner1Orders").value = first?.successfulOrders || 0;
  }
  if (el("winner2Name")) {
    el("winner2Name").value = second?.displayName || "";
  }
  if (el("winner2Orders")) {
    el("winner2Orders").value = second?.successfulOrders || 0;
  }
}

el("calculateMonthlyTop")?.addEventListener("click", () => {
  if (!isAdmin()) return;

  monthlyTopCalculated = calculateMonthlyTop();

  const container = el("monthlyTopResults");
  if (container) {
    container.replaceChildren();

    if (!monthlyTopCalculated.length) {
      container.append(
        makeElement("p", "Aucun client n'a de commande validée ce mois-ci.")
      );
    } else {
      monthlyTopCalculated.forEach((winner, index) => {
        const row = makeElement("div");
        row.className = "panel";

        row.append(
          makeElement("strong", `${index + 1}. ${winner.displayName}`)
        );

        row.append(
          makeElement(
            "p",
            "Commandes réussies : " + winner.successfulOrders
          )
        );

        container.append(row);
      });
    }
  }

  fillWinnerFields(monthlyTopCalculated);

  message(
    "monthlyWinnersAdminMessage",
    "Calcul terminé. Vérifiez les deux gagnants et saisissez leurs primes.",
    "success"
  );
});

// ========================================
// TOP 2 : PUBLIER LES GAGNANTS
// ========================================

el("publishMonthlyWinners")?.addEventListener("click", async () => {
  if (!isAdmin()) return;

  const month = getSelectedContestMonth();
  const winner1Name = value("winner1Name");
  const winner1Orders = Number(value("winner1Orders"));
  const winner1Prize = value("winner1Prize");

  const winner2Name = value("winner2Name");
  const winner2Orders = Number(value("winner2Orders"));
  const winner2Prize = value("winner2Prize");

  if (
    !winner1Name ||
    !winner2Name ||
    !winner1Prize ||
    !winner2Prize ||
    !Number.isFinite(winner1Orders) ||
    !Number.isFinite(winner2Orders)
  ) {
    message(
      "monthlyWinnersAdminMessage",
      "Remplissez les noms, nombres de commandes et les deux primes.",
      "error"
    );
    return;
  }

  try {
    await setDoc(doc(db, "monthlyWinners", month), {
      month,
      winners: [
        {
          position: 1,
          displayName: winner1Name,
          successfulOrders: winner1Orders,
          prize: winner1Prize
        },
        {
          position: 2,
          displayName: winner2Name,
          successfulOrders: winner2Orders,
          prize: winner2Prize
        }
      ],
      publishedAt: serverTimestamp()
    });

    message(
      "monthlyWinnersAdminMessage",
      "Les gagnants du mois ont été publiés.",
      "success"
    );
  } catch (error) {
    console.error(error);
    message("monthlyWinnersAdminMessage", error.message, "error");
  }
});

// ========================================
// TOP 2 : AFFICHAGE PUBLIC DES GAGNANTS
// ========================================

function loadMonthlyWinners() {
  stopListener("winners");

  stopMonthlyWinners = onSnapshot(
    collection(db, "monthlyWinners"),
    snapshot => {
      const container = el("monthlyWinnersList");
      if (!container) return;

      container.replaceChildren();

      const winners = snapshot.docs
        .map(item => ({ id: item.id, ...item.data() }))
        .sort((a, b) => (b.month || "").localeCompare(a.month || ""));

      if (!winners.length) {
        container.append(
          makeElement("p", "Les premiers gagnants seront annoncés ici.")
        );
        return;
      }

      winners.forEach(monthData => {
        const section = makeElement("div");
        section.className = "panel";

        section.append(
          makeElement("h3", "Gagnants du mois : " + monthData.month)
        );

        (monthData.winners || []).forEach(winner => {
          const row = makeElement("div");
          row.className = "panel";

          row.append(
            makeElement(
              "strong",
              `${winner.position === 1 ? "🥇 1er" : "🥈 2e"} : ${winner.displayName}`
            )
          );

          row.append(
            makeElement(
              "p",
              "Commandes réussies : " + (winner.successfulOrders || 0)
            )
          );

          row.append(
            makeElement("p", "Prime : " + (winner.prize || "À annoncer"))
          );

          section.append(row);
        });

        container.append(section);
      });
    },
    error => console.error("Gagnants mensuels :", error)
  );
}

// ========================================
// DLS LEAGUE : INSCRIPTION
// ========================================

el("registerLeague")?.addEventListener("click", async () => {
  if (!currentUser) {
    message("leagueMessage", "Connectez-vous avant l'inscription.", "error");
    el("compte")?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  const teamName = value("teamName");
  const captainName = value("captainName");
  const dlsId = value("dlsId");
  const paymentMethod = value("paymentMethod");
  const payerPhone = value("payerPhone");
  const transactionReference = value("transactionReference");

  if (!teamName || !captainName || !dlsId) {
    message(
      "leagueMessage",
      "Remplissez le nom de l'équipe, le capitaine et l'identifiant DLS.",
      "error"
    );
    return;
  }

  try {
    message("leagueMessage", "Envoi de l'inscription...");

    await addDoc(collection(db, "leagueRegistrations"), {
      teamName,
      captainName,
      dlsId,
      paymentMethod,
      payerPhone,
      transactionReference,
      amount: REGISTRATION_FEE,
      userId: currentUser.uid,
      status: "pending",
      createdAt: serverTimestamp()
    });

    el("teamName").value = "";
    el("captainName").value = "";
    el("dlsId").value = "";
    el("payerPhone").value = "";
    el("transactionReference").value = "";

    message(
      "leagueMessage",
      "Inscription envoyée. Attendez la vérification de votre paiement par GAMIX.",
      "success"
    );
  } catch (error) {
    console.error(error);
    message("leagueMessage", error.message, "error");
  }
});

// ========================================
// ÉQUIPES VALIDÉES PUBLIQUEMENT
// ========================================

function loadApprovedTeams() {
  stopListener("teams");

  stopApprovedTeams = onSnapshot(
    collection(db, "approvedTeams"),
    snapshot => {
      const container = el("approvedTeamsList");

      const teams = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }));

      if (container) {
        container.replaceChildren();

        if (!teams.length) {
          container.append(
            makeElement("p", "Aucune équipe validée pour le moment.")
          );
        } else {
          teams.forEach(team => {
            const card = makeElement("div");
            card.className = "panel";

            card.append(makeElement("strong", team.teamName || "Équipe"));
            card.append(
              makeElement("p", "Capitaine : " + (team.captainName || ""))
            );

            container.append(card);
          });
        }
      }

      const join = el("joinGroupArea");

      if (join) {
        join.replaceChildren();

        const userHasApprovedTeam = teams.some(
          team => team.userId === currentUser?.uid
        );

        if (isAdmin() || userHasApprovedTeam) {
          join.append(
            makeElement(
              "p",
              "Votre équipe est autorisée à rejoindre le groupe WhatsApp :"
            )
          );

          const link = makeElement("a", "Rejoindre le groupe WhatsApp");
          link.href = WHATSAPP_GROUP;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.className = "btn";

          join.append(link);
        }
      }
    },
    error => console.error("Équipes validées :", error)
  );
}

// ========================================
// ADMIN : INSCRIPTIONS LEAGUE
// ========================================

function loadAdminRegistrations() {
  if (!isAdmin()) return;

  stopListener("registrations");

  stopAdminRegistrations = onSnapshot(
    collection(db, "leagueRegistrations"),
    snapshot => {
      const container = el("adminRegistrations");
      if (!container) return;

      container.replaceChildren();

      if (snapshot.empty) {
        container.append(makeElement("p", "Aucune inscription."));
        return;
      }

      snapshot.forEach(item => {
        const registration = item.data();
        const card = makeElement("div");
        card.className = "panel";

        card.append(
          makeElement("strong", registration.teamName || "Équipe")
        );
        card.append(
          makeElement("p", "Capitaine : " + (registration.captainName || ""))
        );
        card.append(
          makeElement("p", "Identifiant DLS : " + (registration.dlsId || ""))
        );
        card.append(
          makeElement("p", "Paiement : " + (registration.paymentMethod || ""))
        );
        card.append(
          makeElement("p", "Téléphone : " + (registration.payerPhone || ""))
        );
        card.append(
          makeElement(
            "p",
            "Référence : " + (registration.transactionReference || "")
          )
        );
        card.append(
          makeElement("p", "Statut : " + (registration.status || "pending"))
        );

        if (registration.status !== "approved") {
          card.append(makeButton("Valider l'équipe", async () => {
            try {
              await setDoc(doc(db, "approvedTeams", item.id), {
                teamName: registration.teamName,
                captainName: registration.captainName,
                userId: registration.userId,
                approvedAt: serverTimestamp()
              });

              await updateDoc(
                doc(db, "leagueRegistrations", item.id),
                { status: "approved" }
              );

              alert("Équipe validée.");
            } catch (error) {
              console.error(error);
              alert(error.message);
            }
          }));
        }

        if (registration.status !== "rejected") {
          card.append(makeButton("Refuser", async () => {
            try {
              await updateDoc(
                doc(db, "leagueRegistrations", item.id),
                { status: "rejected" }
              );
            } catch (error) {
              alert(error.message);
            }
          }));
        }

        container.append(card);
      });
    },
    error => console.error("Inscriptions admin :", error)
  );
}

// ========================================
// ADMIN : GESTION DES UTILISATEURS
// ========================================

function loadAdminUsers() {
  if (!isAdmin()) return;

  stopListener("users");

  stopAdminUsers = onSnapshot(
    collection(db, "users"),
    snapshot => {
      const container = el("adminUsersList");

      allAdminUsers = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }));

      renderMonthlyTopPreview();

      if (!container) return;

      container.replaceChildren();

      snapshot.forEach(item => {
        const user = item.data();
        const row = makeElement("div");
        row.className = "panel";

        row.append(makeElement("strong", user.name || "Utilisateur"));
        row.append(makeElement("p", user.email || ""));
        row.append(makeElement("p", "Rôle : " + (user.role || "buyer")));

        if (item.id !== ADMIN_UID) {
          row.append(makeButton("Définir acheteur", async () => {
            try {
              await updateDoc(doc(db, "users", item.id), {
                role: "buyer"
              });
            } catch (error) {
              alert(error.message);
            }
          }));

          row.append(makeButton("Définir vendeur", async () => {
            try {
              await updateDoc(doc(db, "users", item.id), {
                role: "seller"
              });
            } catch (error) {
              alert(error.message);
            }
          }));
        } else {
          row.append(makeElement("p", "Administrateur principal"));
        }

        container.append(row);
      });
    },
    error => console.error("Utilisateurs admin :", error)
  );
}

// ========================================
// ÉTAT DE CONNEXION
// ========================================

onAuthStateChanged(auth, async user => {
  currentUser = user;
  currentUserData = null;

  clearPrivateListeners();

  show(el("auth-form"), !user);
  show(el("user-panel"), !!user);
  show(el("admin-area"), !!user && isAdmin());

  if (!user) {
    if (el("welcome")) {
      el("welcome").textContent = "Bienvenue";
    }

    if (el("joinGroupArea")) {
      el("joinGroupArea").replaceChildren();
    }

    if (el("gamixMyOrders")) {
      el("gamixMyOrders").textContent =
        "Connectez-vous pour consulter vos commandes.";
    }

    return;
  }

  try {
    const userReference = doc(db, "users", user.uid);
    const userSnapshot = await getDoc(userReference);

    if (userSnapshot.exists()) {
      currentUserData = userSnapshot.data();
    }

    const name =
      currentUserData?.name ||
      user.email ||
      "Client GAMIX";

    if (el("welcome")) {
      el("welcome").textContent = "Bienvenue " + name;
    }

    loadMyOrders();

    if (isAdmin()) {
      show(el("admin-area"), true);

      loadAdminUsers();
      loadAdminOrders();
      loadAdminRegistrations();
      loadAdminProducts();

      if (el("contestMonth") && !el("contestMonth").value) {
        el("contestMonth").value = getCurrentMonthValue();
      }
    } else {
      show(el("admin-area"), false);
    }

    loadApprovedTeams();
  } catch (error) {
    console.error("Erreur compte :", error);
  }
});

// ========================================
// DÉMARRAGE GAMIX
// ========================================

loadSiteAppearance();
loadPaymentSettings();
displayProducts();
loadDlsPackages();
loadApprovedTeams();
loadMonthlyWinners();
updatePlayerIdField();

console.log("GAMIX app.js chargé.");
