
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
  collection,
  addDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// ======================================
// GAMIX CONFIGURATION
// ======================================

const ADMIN_UID = "ZVRrZbwYkVZuRlmdbQie2iCktZQ2";
const REGISTRATION_FEE = 500;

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

const WHATSAPP_GROUP_LINK =
  "https://chat.whatsapp.com/HDxJpIeNa082ulFRcn0VN6?s=sh&p=a&iam=2";

const CONTACT_NUMBERS = ["33627004", "44564301"];

function accountMessage(message) {
  el("accountMessage").textContent = message;
}

function shopMessage(message) {
  el("shopMessage").textContent = message;
}

// ======================================
// GAMIX ACCOUNT INTERFACE
// ======================================

const account = document.getElementById("compte");
const section = document.createElement("section");
section.id = "gamix-account";

section.innerHTML = `
<style>
#gamix-account,#gamix-shop,#gamix-orders,
#gamix-dls-store {
  color:var(--gamix-text,#ffffff);
}

#gamix-account .account-box,
#gamix-shop .shop-box,
#gamix-orders .order-box,
#gamix-orders .order-card {
  background:var(--gamix-card,#14243a);
  padding:16px;
  border-radius:14px;
  max-width:600px;
  margin:15px auto;
  color:var(--gamix-text,#ffffff);
  border:1px solid #263e5d;
}

#gamix-account input,#gamix-account select,
#gamix-shop input,#gamix-shop textarea,
#gamix-shop select,#gamix-orders input,
#gamix-orders select,#gamix-orders textarea,
#gamix-dls-store input,#gamix-dls-store select,
#gamix-dls-store textarea {
  width:100%;
  padding:12px;
  margin:7px 0;
  border-radius:7px;
  border:1px solid #456;
  background:white;
  color:#111;
  box-sizing:border-box;
}

#gamix-shop textarea,#gamix-orders textarea,
#gamix-dls-store textarea {
  min-height:90px;
}

#gamix-account button,#gamix-shop button,
#gamix-orders button,#gamix-dls-store button {
  padding:11px 14px;
  border:0;
  border-radius:7px;
  background:var(--gamix-button,#0284c7);
  color:white;
  cursor:pointer;
  margin:5px 0;
}

#gamix-account button:disabled,
#gamix-orders button:disabled {
  opacity:.5;
}

#gamix-account .password-box {
  display:flex;
  gap:5px;
}

#gamix-account .password-box input {
  flex:1;
  min-width:0;
}

#gamix-account .eye {
  background:#263e5d;
}

#gamix-account .status,#gamix-shop .status,
#gamix-orders .order-status {
  color:#38bdf8;
  overflow-wrap:anywhere;
}

#gamix-shop .product-card,
#gamix-account .admin-card,
#gamix-orders .order-card {
  background:var(--gamix-card,#142f4d);
  border:1px solid #263e5d;
  border-radius:12px;
  padding:15px;
  margin:12px auto;
  color:var(--gamix-text,#ffffff);
}

#gamix-shop .product-image {
  width:100%;
  max-height:240px;
  object-fit:cover;
  border-radius:10px;
}

#gamix-shop .product-price {
  color:#38bdf8;
  font-weight:bold;
}

#gamix-wallet {
  background:var(--gamix-card,#0b1b30);
  border:1px solid #263e5d;
  border-radius:14px;
  padding:18px;
  margin:20px auto;
  max-width:600px;
  color:var(--gamix-text,#ffffff);
}

#gamix-wallet .wallet-card {
  background:#142f4d;
  padding:15px;
  border-radius:12px;
  text-align:center;
  margin:10px 0;
}

#gamix-wallet .wallet-card h2 {
  color:#38bdf8;
  font-size:32px;
}

#gamix-wallet .wallet-status {
  color:#facc15;
  font-size:13px;
}

#gamix-wallet input {
  width:100%;
  padding:12px;
  margin:8px 0;
}

#gamix-account .admin-card button {
  margin-right:6px;
}

#gamix-orders .contact-box {
  background:#0b1b30;
  padding:12px;
  border-radius:10px;
  margin-top:12px;
}

#gamix-dls-store .dls-card {
  background:var(--gamix-card,#142f4d);
  border:1px solid #263e5d;
  border-radius:13px;
  padding:14px;
  margin:12px 0;
  color:var(--gamix-text,#ffffff);
}

#gamix-dls-store .dls-card img {
  width:100%;
  max-height:240px;
  object-fit:cover;
  border-radius:10px;
}

#gamix-dls-store .dls-price {
  color:#38bdf8;
  font-size:20px;
  font-weight:bold;
}

#gamix-dls-store .dls-admin-form {
  background:var(--gamix-card,#0b1b30);
  padding:15px;
  border-radius:12px;
  margin:15px 0;
}

#gamix-dls-store .dls-small {
  color:#94a3b8;
  font-size:13px;
}

#gamix-site-logo-area {
  text-align:center;
  margin-bottom:20px;
}

#gamixSiteLogo {
  max-width:150px;
  max-height:120px;
  object-fit:contain;
  margin:auto;
}

#gamix-site-settings {
  background:var(--gamix-card,#0b1b30);
  padding:15px;
  border-radius:12px;
  margin:15px 0;
}

#gamix-site-settings input[type="url"] {
  width:100%;
}

#gamix-site-settings input[type="color"] {
  width:100%;
  height:45px;
  padding:4px;
}
</style>

<div class="account-box">

<div id="gamix-site-logo-area">
<img id="gamixSiteLogo" alt="Logo GAMIX" hidden>
<h2>🎮 GAMIX</h2>
</div>

<h2>🎮 GAMIX - Espace membre</h2>

<div id="auth-form">
<h3>Créer un compte</h3>

<input id="fullName" placeholder="Nom complet">
<input id="email" type="email" placeholder="Adresse e-mail">

<div class="password-box">
<input id="password" type="password" placeholder="Créer un mot de passe">
<button class="eye" id="showPassword" type="button">👁️</button>
</div>

<select id="role">
<option value="buyer">Acheteur</option>
<option value="seller">Vendeur</option>
<option value="both">Acheteur et vendeur</option>
</select>

<button id="register" type="button">S'inscrire</button>

<hr>

<h3>Se connecter</h3>
<input id="loginEmail" type="email" placeholder="Adresse e-mail">

<div class="password-box">
<input id="loginPassword" type="password" placeholder="Mot de passe">
<button class="eye" id="showLoginPassword" type="button">👁️</button>
</div>

<button id="login" type="button">Connexion</button>
<button id="reset" type="button">Mot de passe oublié ?</button>
</div>

<div id="user-panel" hidden>
<h3 id="welcome"></h3>
<p>Bienvenue dans votre espace GAMIX.</p>

<div id="gamix-wallet">
<h3>💳 GAMIX WALLET</h3>

<div class="wallet-card">
<p>Mon solde disponible</p>
<h2>0 HTG</h2>
<p class="wallet-status">Wallet en préparation.</p>
</div>

<div class="wallet-card">
<h3>Historique des transactions</h3>
<p>Aucune transaction pour le moment.</p>
</div>

<div class="wallet-card">
<h3>🏆 GAMIX DLS LEAGUE</h3>
<p>Frais d'inscription : <strong>500 HTG</strong></p>

<div id="leaguePaymentInfo"
style="background:#142f4d;padding:14px;border-radius:10px;margin:12px 0">
<h4>💳 Paiement par NatCash</h4>
<p>Envoyez 500 HTG au numéro NatCash ci-dessous :</p>
<p><strong id="publicNatCash" style="font-size:20px;color:#38bdf8">Chargement...</strong></p>
<button id="copyNatCash" type="button">Copier le numéro</button>
<p>Après le transfert, indiquez le numéro utilisé et la référence de transaction.</p>
</div>

<input id="teamName" placeholder="Nom de ton équipe">
<input id="captainName" placeholder="Nom du capitaine">
<input id="dlsId" placeholder="Identifiant DLS">

<select id="paymentMethod">
<option value="">Choisir le paiement</option>
<option value="NatCash">NatCash - Paiement effectué</option>
<option value="pending">Paiement en attente - Pas encore payé</option>
</select>

<input id="payerPhone" type="tel" placeholder="Numéro utilisé pour le transfert">
<input id="transactionReference" placeholder="Référence de la transaction">

<button id="registerLeague" type="button">Envoyer mon inscription</button>
<p id="leagueMessage" class="wallet-status"></p>

<div id="approvedTeamsArea"
style="margin-top:18px;background:#0b1b30;padding:14px;border-radius:10px">
<h3>🏆 Équipes officiellement validées</h3>
<div id="approvedTeamsList">Chargement des équipes...</div>
</div>

<div id="joinGroupArea" hidden
style="background:#14532d;padding:14px;border-radius:10px;margin-top:12px;text-align:center">
<h3>✅ Inscription acceptée !</h3>
<p>Vous pouvez rejoindre le groupe WhatsApp officiel.</p>
<a id="joinWhatsAppGroup"
href="${WHATSAPP_GROUP_LINK}" target="_blank"
rel="noopener noreferrer"
style="display:inline-block;background:#16a34a;color:white;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">
REJOINDRE LE GROUPE
</a>
</div>
</div>

<div id="admin-area" hidden>
<hr>
<h2>🛡️ GAMIX Administration</h2>

<h3>Configuration des paiements</h3>
<label>Numéro MonCash (facultatif)</label>
<input id="adminMonCash" placeholder="Numéro MonCash">
<label>Numéro NatCash (obligatoire)</label>
<input id="adminNatCash" placeholder="Numéro NatCash">
<button id="savePaymentNumbers" type="button">Enregistrer les numéros</button>
<p id="adminMessage" class="status"></p>

<hr>
<h3>📋 Inscriptions DLS</h3>
<div id="adminRegistrations">Chargement...</div>

<hr>
<h3>🎨 Personnalisation du site GAMIX</h3>

<div id="gamix-site-settings">

<label>Lien du logo GAMIX</label>
<input id="siteLogoUrl" type="url" placeholder="https://...">

<label>Couleur de fond du site</label>
<input id="siteBgColor" type="color" value="#071426">

<label>Couleur des cartes</label>
<input id="siteCardColor" type="color" value="#14243a">

<label>Couleur des boutons</label>
<input id="siteButtonColor" type="color" value="#0284c7">

<label>Couleur du texte</label>
<input id="siteTextColor" type="color" value="#ffffff">

<button id="saveSiteAppearance" type="button">
Enregistrer l'apparence
</button>

<p id="siteAppearanceMessage" class="status"></p>
</div>

<hr>
<div id="dls-admin-area"></div>
</div>

<button id="logout" type="button">Déconnexion</button>
</div>

<p class="status" id="accountMessage"></p>
</div>
`;

if (account) account.appendChild(section);
else document.body.appendChild(section);

// ======================================
// PASSWORD VISIBILITY
// ======================================

function togglePassword(inputId, buttonId) {
  const input = el(inputId);
  const button = el(buttonId);

  button.onclick = () => {
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    button.textContent = visible ? "🙈" : "👁️";
  };
}

togglePassword("password", "showPassword");
togglePassword("loginPassword", "showLoginPassword");

// ======================================
// CREATE ACCOUNT
// ======================================

el("register").onclick = async () => {
  const name = el("fullName").value.trim();
  const email = el("email").value.trim();
  const password = el("password").value;
  const role = el("role").value;

  if (!name || !email || !password) {
    accountMessage("Veuillez remplir tous les champs.");
    return;
  }

  if (password.length < 6) {
    accountMessage("Le mot de passe doit contenir au moins 6 caractères.");
    return;
  }

  try {
    const result = await createUserWithEmailAndPassword(auth,email,password);
    await updateProfile(result.user,{displayName:name});

    await setDoc(doc(db,"users",result.user.uid),{
      name,email,role,createdAt:serverTimestamp()
    });

    accountMessage("Compte créé avec succès !");
  } catch(error) {
    accountMessage("Erreur : " + error.message);
  }
};

// ======================================
// LOGIN
// ======================================

el("login").onclick = async () => {
  try {
    await signInWithEmailAndPassword(
      auth,el("loginEmail").value.trim(),el("loginPassword").value
    );
    accountMessage("Connexion réussie !");
  } catch(error) {
    accountMessage("Erreur : " + error.message);
  }
};

// ======================================
// PASSWORD RESET
// ======================================

el("reset").onclick = async () => {
  const email = el("loginEmail").value.trim();

  if (!email) {
    accountMessage("Entrez votre adresse e-mail.");
    return;
  }

  try {
    await sendPasswordResetEmail(auth,email);
    accountMessage("Consultez votre boîte e-mail.");
  } catch(error) {
    accountMessage("Erreur : " + error.message);
  }
};

// ======================================
// LOGOUT
// ======================================

el("logout").onclick = async () => {
  try {
    await signOut(auth);
    accountMessage("Vous êtes déconnecté.");
  } catch(error) {
    accountMessage("Erreur : " + error.message);
  }
};

// ======================================
// GAMIX SITE APPEARANCE
// ======================================

function applySiteAppearance(data = {}) {
  const bg = data.bgColor || "#071426";
  const card = data.cardColor || "#14243a";
  const button = data.buttonColor || "#0284c7";
  const text = data.textColor || "#ffffff";

  document.documentElement.style.setProperty("--gamix-bg",bg);
  document.documentElement.style.setProperty("--gamix-card",card);
  document.documentElement.style.setProperty("--gamix-button",button);
  document.documentElement.style.setProperty("--gamix-text",text);

  document.body.style.backgroundColor = bg;
  document.body.style.color = text;

  let style = document.getElementById("gamix-theme-style");

  if (!style) {
    style = document.createElement("style");
    style.id = "gamix-theme-style";
    document.head.appendChild(style);
  }

  style.textContent = `
    body {
      background:var(--gamix-bg)!important;
      color:var(--gamix-text)!important;
    }

    #gamix-account .account-box,
    #gamix-shop .shop-box,
    #gamix-orders .order-box,
    #gamix-orders .order-card,
    #gamix-shop .product-card,
    #gamix-account .admin-card,
    #gamix-wallet,
    #gamix-dls-store .dls-card,
    #gamix-dls-store .dls-admin-form {
      background:var(--gamix-card)!important;
      color:var(--gamix-text)!important;
    }

    #gamix-account button,
    #gamix-shop button,
    #gamix-orders button,
    #gamix-dls-store button {
      background:var(--gamix-button)!important;
      color:white!important;
    }

    #gamix-account,
    #gamix-shop,
    #gamix-orders,
    #gamix-dls-store {
      color:var(--gamix-text)!important;
    }
  `;

  const logo = el("gamixSiteLogo");

  if (logo) {
    if (data.logoUrl && /^https?:\/\//i.test(data.logoUrl)) {
      logo.src = data.logoUrl;
      logo.hidden = false;
      logo.onerror = () => logo.hidden = true;
    } else {
      logo.hidden = true;
    }
  }

  if (el("siteLogoUrl")) el("siteLogoUrl").value = data.logoUrl || "";
  if (el("siteBgColor")) el("siteBgColor").value = bg;
  if (el("siteCardColor")) el("siteCardColor").value = card;
  if (el("siteButtonColor")) el("siteButtonColor").value = button;
  if (el("siteTextColor")) el("siteTextColor").value = text;
}

async function loadSiteAppearance() {
  try {
    const result = await getDoc(doc(db,"settings","siteAppearance"));

    if (result.exists()) {
      applySiteAppearance(result.data());
    } else {
      applySiteAppearance({});
    }
  } catch(error) {
    console.error("Erreur apparence GAMIX :",error);
    applySiteAppearance({});
  }
}

loadSiteAppearance();

el("saveSiteAppearance").onclick = async () => {
  if (!isAdmin) {
    el("siteAppearanceMessage").textContent =
      "Accès administrateur refusé.";
    return;
  }

  const logoUrl = el("siteLogoUrl").value.trim();

  if (logoUrl && !/^https?:\/\//i.test(logoUrl)) {
    el("siteAppearanceMessage").textContent =
      "Lyen logo a pa valab.";
    return;
  }

  const data = {
    logoUrl,
    bgColor:el("siteBgColor").value,
    cardColor:el("siteCardColor").value,
    buttonColor:el("siteButtonColor").value,
    textColor:el("siteTextColor").value,
    updatedAt:serverTimestamp()
  };

  const button = el("saveSiteAppearance");
  button.disabled = true;

  try {
    await setDoc(doc(db,"settings","siteAppearance"),data);
    applySiteAppearance(data);

    el("siteAppearanceMessage").textContent =
      "Aparans GAMIX la anrejistre avèk siksè !";
  } catch(error) {
    el("siteAppearanceMessage").textContent =
      "Erreur : " + error.message;
  } finally {
    button.disabled = false;
  }
};

// ======================================
// GAMIX SHOP
// ======================================

const shop = document.createElement("section");
shop.id = "gamix-shop";

shop.innerHTML = `
<h2 class="section-title">🛒 GAMIX - Publier un produit</h2>

<div class="shop-box" id="seller-form" hidden>
<h3>Ajouter un produit</h3>

<input id="productName" placeholder="Nom du produit">
<textarea id="productDescription" placeholder="Description du produit"></textarea>
<input id="productPrice" type="number" min="0" step="0.01" placeholder="Prix du produit">

<label>Photo du produit - lien image</label>
<input id="productImageUrl" type="url" placeholder="https://...">

<select id="productCategory">
<option value="">Choisir une catégorie</option>
<option value="console">Consoles</option>
<option value="accessory">Accessoires</option>
<option value="pc">PC Gaming</option>
<option value="game">Jeux vidéo</option>
<option value="other">Autres</option>
</select>

<button id="publishProduct" type="button">Publier le produit</button>
<p class="status" id="shopMessage"></p>
</div>

<h2 class="section-title">🎮 Produits disponibles</h2>
<div id="publishedProducts"></div>
`;

const boutique = document.getElementById("boutique");
if (boutique) boutique.appendChild(shop);
else document.body.appendChild(shop);

// ======================================
// PUBLISH PRODUCT
// ======================================

el("publishProduct").onclick = async () => {
  if (!currentUser || !["seller","both"].includes(currentRole)) {
    shopMessage("Vous devez avoir un compte vendeur.");
    return;
  }

  const name = el("productName").value.trim();
  const description = el("productDescription").value.trim();
  const price = Number(el("productPrice").value);
  const category = el("productCategory").value;
  const imageUrl = el("productImageUrl").value.trim();

  if (!name || !description || !category ||
      el("productPrice").value === "" ||
      !Number.isFinite(price) || price < 0) {
    shopMessage("Veuillez remplir correctement tous les champs.");
    return;
  }

  if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
    shopMessage("Lyen foto a pa valab.");
    return;
  }

  try {
    await addDoc(collection(db,"products"),{
      name,description,price,category,imageUrl,
      sellerId:currentUser.uid,
      createdAt:serverTimestamp()
    });

    el("productName").value = "";
    el("productDescription").value = "";
    el("productPrice").value = "";
    el("productImageUrl").value = "";
    el("productCategory").value = "";

    shopMessage("Produit publié avec succès !");
  } catch(error) {
    shopMessage("Erreur : " + error.message);
  }
};

// ======================================
// DISPLAY PRODUCTS
// ======================================

function displayProducts() {
  const container = el("publishedProducts");
  if (!container) return;

  if (stopProducts) stopProducts();

  stopProducts = onSnapshot(collection(db,"products"),snapshot => {
    container.replaceChildren();

    if (snapshot.empty) {
      container.textContent = "Aucun produit publié pour le moment.";
      return;
    }

    snapshot.forEach(productDoc => {
      const product = productDoc.data();
      const id = productDoc.id;
      const card = document.createElement("div");
      card.className = "product-card";

      if (product.imageUrl) {
        const image = document.createElement("img");
        image.src = product.imageUrl;
        image.alt = product.name || "Produit";
        image.className = "product-image";
        image.onerror = () => image.remove();
        card.appendChild(image);
      }

      const title = document.createElement("h3");
      title.textContent = product.name || "Produit";

      const description = document.createElement("p");
      description.textContent = product.description || "";

      const price = document.createElement("p");
      price.className = "product-price";
      price.textContent = "Prix : " + product.price + " HTG";

      const category = document.createElement("p");
      category.textContent = "Catégorie : " + product.category;

      card.append(title,description,price,category);

      if (currentUser && product.sellerId === currentUser.uid) {
        const edit = document.createElement("button");
        edit.textContent = "Modifier";

        edit.onclick = async () => {
          const newName = prompt("Nouveau nom :",product.name);
          if (newName === null || !newName.trim()) return;

          const newDescription = prompt("Nouvelle description :",product.description);
          if (newDescription === null || !newDescription.trim()) return;

          const newPrice = prompt("Nouveau prix :",product.price);
          if (newPrice === null || newPrice.trim() === "") return;

          const parsedPrice = Number(newPrice);
          if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
            alert("Prix invalide.");
            return;
          }

          const newImage = prompt("Nouveau lien photo :",product.imageUrl || "");
          if (newImage === null) return;

          if (newImage.trim() && !/^https?:\/\//i.test(newImage.trim())) {
            alert("Lyen foto a pa valab.");
            return;
          }

          try {
            await updateDoc(doc(db,"products",id),{
              name:newName.trim(),
              description:newDescription.trim(),
              price:parsedPrice,
              imageUrl:newImage.trim()
            });
          } catch(error) {
            alert("Erreur : " + error.message);
          }
        };

        const remove = document.createElement("button");
        remove.textContent = "Supprimer";

        remove.onclick = async () => {
          if (!confirm("Supprimer ce produit ?")) return;
          try {
            await deleteDoc(doc(db,"products",id));
          } catch(error) {
            alert("Erreur : " + error.message);
          }
        };

        card.append(edit,remove);
      }

      container.appendChild(card);
    });
  },error => {
    container.textContent = "Erreur : " + error.message;
  });
}

// ======================================
// PAYMENT NUMBERS
// ======================================

async function loadPaymentNumbers() {
  try {
    const snapshot = await getDoc(doc(db,"settings","paymentMethods"));

    if (snapshot.exists()) {
      const data = snapshot.data();
      el("adminMonCash").value = data.monCash || "";
      el("adminNatCash").value = data.natCash || "";
    }
  } catch(error) {
    el("adminMessage").textContent = "Erreur : " + error.message;
  }
}

async function loadPublicPaymentNumber() {
  const display = el("publicNatCash");
  const copyButton = el("copyNatCash");
  if (!display) return;

  let number = "";

  try {
    const snapshot = await getDoc(doc(db,"settings","paymentMethods"));

    if (snapshot.exists()) {
      number = (snapshot.data().natCash || "").trim();
    }

    display.textContent = number ||
      "Numéro NatCash indisponible. Contactez l'administration.";

    if (copyButton) {
      copyButton.onclick = async () => {
        if (!number) {
          alert("Le numéro NatCash n'est pas disponible.");
          return;
        }

        try {
          await navigator.clipboard.writeText(number);
          alert("Numéro NatCash copié.");
        } catch(error) {
          alert("Copiez le numéro manuellement : " + number);
        }
      };
    }
  } catch(error) {
    display.textContent = "Impossible de charger le numéro NatCash.";
  }
}

el("savePaymentNumbers").onclick = async () => {
  if (!isAdmin) {
    el("adminMessage").textContent = "Accès administrateur refusé.";
    return;
  }

  const monCash = el("adminMonCash").value.trim();
  const natCash = el("adminNatCash").value.trim();

  if (!natCash) {
    el("adminMessage").textContent = "Entrez votre numéro NatCash.";
    return;
  }

  try {
    await setDoc(doc(db,"settings","paymentMethods"),{
      monCash:monCash || "",
      natCash,
      updatedAt:serverTimestamp()
    });

    el("adminMessage").textContent = "Numéros enregistrés avec succès.";
    await loadPublicPaymentNumber();
  } catch(error) {
    el("adminMessage").textContent = "Erreur : " + error.message;
  }
};

// ======================================
// DLS LEAGUE REGISTRATION
// ======================================

el("registerLeague").onclick = async () => {
  if (!currentUser) {
    el("leagueMessage").textContent = "Connectez-vous d'abord.";
    return;
  }

  const teamName = el("teamName").value.trim();
  const captainName = el("captainName").value.trim();
  const dlsId = el("dlsId").value.trim();
  const paymentMethod = el("paymentMethod").value;
  const payerPhone = el("payerPhone").value.trim();
  const transactionReference = el("transactionReference").value.trim();

  if (!teamName || !captainName || !dlsId || !paymentMethod) {
    el("leagueMessage").textContent = "Veuillez remplir les champs obligatoires.";
    return;
  }

  if (paymentMethod === "NatCash" && (!payerPhone || !transactionReference)) {
    el("leagueMessage").textContent = "Entrez le numéro utilisé et la référence du transfert.";
    return;
  }

  try {
    await addDoc(collection(db,"leagueRegistrations"),{
      teamName,captainName,dlsId,paymentMethod,
      payerPhone:payerPhone || "",
      transactionReference:transactionReference || "",
      paymentStatus:paymentMethod === "NatCash" ? "declared" : "awaiting_payment",
      amount:REGISTRATION_FEE,
      userId:currentUser.uid,
      email:currentUser.email || "",
      status:"pending",
      createdAt:serverTimestamp()
    });

    el("teamName").value = "";
    el("captainName").value = "";
    el("dlsId").value = "";
    el("paymentMethod").value = "";
    el("payerPhone").value = "";
    el("transactionReference").value = "";

    el("leagueMessage").textContent =
      paymentMethod === "NatCash"
        ? "Inscription envoyée ! Paiement à vérifier."
        : "Inscription envoyée ! Payez 500 HTG par NatCash avant validation.";
  } catch(error) {
    el("leagueMessage").textContent = "Erreur : " + error.message;
  }
};

// ======================================
// APPROVED TEAMS
// ======================================

function displayApprovedTeams() {
  const container = el("approvedTeamsList");
  if (!container) return;

  if (stopApprovedTeams) stopApprovedTeams();

  stopApprovedTeams = onSnapshot(collection(db,"approvedTeams"),snapshot => {
    container.replaceChildren();

    if (snapshot.empty) {
      container.textContent = "Aucune équipe validée pour le moment.";
      return;
    }

    snapshot.forEach(teamDoc => {
      const team = teamDoc.data();
      const card = document.createElement("div");

      card.style.cssText =
        "background:#142f4d;border:1px solid #263e5d;border-radius:10px;padding:12px;margin:10px 0";

      const name = document.createElement("h4");
      name.textContent = team.teamName || "Équipe";

      const captain = document.createElement("p");
      captain.textContent = "Capitaine : " + (team.captainName || "Non précisé");

      const status = document.createElement("p");
      status.textContent = "✅ Inscription validée";
      status.style.color = "#4ade80";

      card.append(name,captain,status);
      container.appendChild(card);
    });
  },error => {
    container.textContent = "Erreur : " + error.message;
  });
}

// ======================================
// WATCH MY LEAGUE REGISTRATION
// ======================================

function watchMyLeagueRegistration(user) {
  const joinArea = el("joinGroupArea");
  if (!joinArea) return;

  joinArea.hidden = true;

  if (stopMyRegistration) stopMyRegistration();

  const myRegistrations = query(
    collection(db,"leagueRegistrations"),
    where("userId","==",user.uid)
  );

  stopMyRegistration = onSnapshot(myRegistrations,snapshot => {
    const approved = snapshot.docs.some(
      registration => registration.data().status === "approved"
    );

    joinArea.hidden = !approved;
  },error => {
    joinArea.hidden = true;
    console.error(error);
  });
}

// ======================================
// ADMIN DLS REGISTRATIONS
// ======================================

function displayAdminRegistrations() {
  const container = el("adminRegistrations");
  if (!container || !isAdmin) return;

  if (stopRegistrations) stopRegistrations();

  stopRegistrations = onSnapshot(collection(db,"leagueRegistrations"),snapshot => {
    container.replaceChildren();

    if (snapshot.empty) {
      container.textContent = "Aucune inscription pour le moment.";
      return;
    }

    snapshot.forEach(registrationDoc => {
      const data = registrationDoc.data();
      const id = registrationDoc.id;
      const card = document.createElement("div");
      card.className = "admin-card";

      const title = document.createElement("h3");
      title.textContent = data.teamName || "Équipe";

      const details = document.createElement("p");
      details.style.whiteSpace = "pre-line";
      details.textContent =
        "Capitaine : " + (data.captainName || "") +
        "\nDLS ID : " + (data.dlsId || "") +
        "\nPaiement : " + (data.paymentMethod || "") +
        "\nTéléphone : " + (data.payerPhone || "") +
        "\nRéférence : " + (data.transactionReference || "Non fournie") +
        "\nMontant : " + (data.amount || 0) + " HTG" +
        "\nStatut : " + (data.status || "pending") +
        "\nE-mail : " + (data.email || "");

      card.append(title,details);

      if (data.status === "pending") {
        const approve = document.createElement("button");
        approve.textContent = "Accepter";

        approve.onclick = async () => {
          if (!confirm("As-tu vérifié que les 500 HTG ont bien été reçus ?")) return;

          try {
            await setDoc(doc(db,"approvedTeams",id),{
              teamName:data.teamName || "Équipe",
              captainName:data.captainName || "Non précisé",
              status:"approved",
              approvedAt:serverTimestamp()
            });

            await updateDoc(doc(db,"leagueRegistrations",id),{
              status:"approved",
              paymentStatus:"paid",
              reviewedAt:serverTimestamp()
            });
          } catch(error) {
            alert("Erreur : " + error.message);
          }
        };

        const reject = document.createElement("button");
        reject.textContent = "Refuser";

        reject.onclick = async () => {
          if (!confirm("Refuser cette inscription ?")) return;

          try {
            await deleteDoc(doc(db,"approvedTeams",id));

            await updateDoc(doc(db,"leagueRegistrations",id),{
              status:"rejected",
              reviewedAt:serverTimestamp()
            });
          } catch(error) {
            alert("Erreur : " + error.message);
          }
        };

        card.append(approve,reject);
      }

      container.appendChild(card);
    });
  },error => {
    container.textContent = "Erreur : " + error.message;
  });
}

// ======================================
// GAMIX ORDER SYSTEM
// ======================================

const orderSection = document.createElement("section");
orderSection.id = "gamix-orders";

orderSection.innerHTML = `
<div class="order-box">
<h2>🛍️ Commander sur GAMIX</h2>
<p>Choisissez le service que vous souhaitez commander.</p>

<select id="gamixOrderService">
<option value="">Choisir un service</option>
<option value="DLS Coins">DLS - Coins</option>
<option value="DLS Diamonds">DLS - Diamonds</option>
<option value="DLS Season Pass">DLS - Season Pass</option>
<option value="Free Fire">Free Fire - Diamants</option>
<option value="FC Mobile">FC Mobile</option>
<option value="eFootball">eFootball</option>
<option value="Recharge Digicel">Recharge Digicel</option>
<option value="Recharge Natcom">Recharge Natcom</option>
<option value="Création de logo ou affiche">Création de logo ou affiche</option>
<option value="Netflix">Abonnement Netflix</option>
</select>

<input id="gamixOrderPackage" placeholder="Pakè ou sèvis ou vle a">

<textarea id="gamixOrderDetails"
placeholder="Detay kòmand lan (ID jwèt, nimewo telefòn, detay logo, elatriye)"></textarea>

<input id="gamixOrderReference"
placeholder="Référence de votre transfert NatCash">

<button id="gamixSendOrder" type="button">Envoyer ma commande</button>
<p id="gamixOrderMessage" class="order-status"></p>

<div class="contact-box">
<h3>Contact GAMIX</h3>
<p>33627004</p>
<p>44564301</p>
</div>
</div>

<div class="order-box">
<h3>📦 Mes commandes</h3>
<div id="gamixMyOrders">Connectez-vous pour voir vos commandes.</div>
</div>
`;

el("user-panel").appendChild(orderSection);

// ======================================
// DLS STORE
// ======================================

const dlsStore = document.createElement("section");
dlsStore.id = "gamix-dls-store";

dlsStore.innerHTML = `
<div class="dls-card">
<h2>🎮 GAMIX DLS STORE</h2>
<p>DLS Coins • DLS Diamonds • DLS Season Pass</p>
<div id="dlsCustomerPackages">Chargement des pakè yo...</div>
</div>

<div class="dls-card" id="dlsPackageDetails" hidden>
<h3 id="dlsDetailName"></h3>
<img id="dlsDetailImage" alt="Photo du pakè" hidden>
<p id="dlsDetailDescription"></p>
<p id="dlsDetailAmount"></p>
<p class="dls-price" id="dlsDetailPrice"></p>

<label>Quantité de pakè</label>
<input id="dlsBuyQuantity" type="number" min="1" step="1" value="1">

<p class="dls-price" id="dlsBuyTotal"></p>
<button id="dlsChoosePackage" type="button">Choisir ce pakè</button>
<p id="dlsChooseMessage"></p>
</div>
`;

orderSection.prepend(dlsStore);

// ======================================
// DLS ADMIN INTERFACE
// ======================================

el("dls-admin-area").innerHTML = `
<h3>🛡️ Gestion des pakè DLS</h3>

<div class="dls-admin-form">
<h4>➕ Ajouter un pakè</h4>

<label>Catégorie</label>
<select id="dlsAdminType">
<option value="DLS Coins">DLS Coins</option>
<option value="DLS Diamonds">DLS Diamonds</option>
<option value="DLS Season Pass">DLS Season Pass</option>
</select>

<label>Nom du pakè</label>
<input id="dlsAdminName" placeholder="Exemple : 1000 Coins">

<label>Quantité</label>
<input id="dlsAdminAmount" placeholder="Exemple : 1000 Coins">

<label>Prix en HTG</label>
<input id="dlsAdminPrice" type="number" min="1" step="1" placeholder="Entrez le prix">

<label>Lien de la photo</label>
<input id="dlsAdminImage" type="url" placeholder="https://...">

<label>Description et détails</label>
<textarea id="dlsAdminDescription" placeholder="Détails du produit..."></textarea>

<button id="dlsAdminSave" type="button">Enregistrer le pakè</button>
<p id="dlsAdminMessage" class="status"></p>
</div>

<h4>📦 Pakè enregistrés</h4>
<div id="dlsAdminPackageList">Chargement...</div>
`;

// ======================================
// DLS VARIABLES
// ======================================

let dlsPackages = [];
let selectedDlsPackage = null;

function formatHTG(amount) {
  return Number(amount || 0).toLocaleString("fr-FR") + " HTG";
}

// ======================================
// DLS TOTAL CALCULATION
// ======================================

function calculateDlsTotal() {
  if (!selectedDlsPackage) return;

  let quantity = Math.floor(Number(el("dlsBuyQuantity").value));

  if (!Number.isFinite(quantity) || quantity < 1) quantity = 1;

  el("dlsBuyQuantity").value = quantity;

  const total = selectedDlsPackage.price * quantity;

  el("dlsBuyTotal").textContent =
    "Total à payer : " + formatHTG(total);
}

el("dlsBuyQuantity").oninput = calculateDlsTotal;

// ======================================
// DLS PACKAGE DETAILS
// ======================================

function openDlsPackage(item) {
  selectedDlsPackage = item;

  el("dlsPackageDetails").hidden = false;
  el("dlsDetailName").textContent = item.name || "Pakè DLS";
  el("dlsDetailDescription").textContent = item.description || "";
  el("dlsDetailAmount").textContent = "Quantité : " + (item.amount || "");

  el("dlsDetailPrice").textContent =
    "Prix : " + formatHTG(item.price);

  const image = el("dlsDetailImage");

  if (item.imageUrl) {
    image.src = item.imageUrl;
    image.hidden = false;
    image.onerror = () => {
      image.hidden = true;
    };
  } else {
    image.hidden = true;
  }

  el("dlsBuyQuantity").value = 1;
  el("dlsChooseMessage").textContent = "";

  calculateDlsTotal();

  el("dlsPackageDetails").scrollIntoView({
    behavior:"smooth",
    block:"center"
  });
}

// ======================================
// DLS CUSTOMER PACKAGE LIST
// ======================================

function displayDlsCustomerPackages() {
  const container = el("dlsCustomerPackages");
  if (!container) return;

  container.replaceChildren();

  const available = dlsPackages.filter(item => item.active !== false);

  if (!available.length) {
    container.textContent = "Aucun pakè DLS disponible pour le moment.";
    return;
  }

  available.forEach(item => {
    const card = document.createElement("div");
    card.className = "dls-card";

    if (item.imageUrl) {
      const image = document.createElement("img");
      image.src = item.imageUrl;
      image.alt = item.name || "Pakè DLS";
      image.onerror = () => image.remove();
      card.appendChild(image);
    }

    const type = document.createElement("p");
    type.textContent = item.type || "DLS";

    const name = document.createElement("h3");
    name.textContent = item.name || "Pakè";

    const amount = document.createElement("p");
    amount.textContent = "Quantité : " + (item.amount || "");

    const price = document.createElement("p");
    price.className = "dls-price";
    price.textContent = formatHTG(item.price);

    const description = document.createElement("p");
    description.textContent = item.description || "";

    const button = document.createElement("button");
    button.textContent = "Voir détails et commander";
    button.onclick = () => openDlsPackage(item);

    card.append(type,name,amount,price,description,button);
    container.appendChild(card);
  });
}

// ======================================
// DLS SAVE PACKAGE
// ======================================

el("dlsAdminSave").onclick = async () => {
  if (!isAdmin) {
    el("dlsAdminMessage").textContent = "Accès administrateur refusé.";
    return;
  }

  const type = el("dlsAdminType").value;
  const name = el("dlsAdminName").value.trim();
  const amount = el("dlsAdminAmount").value.trim();
  const priceInput = el("dlsAdminPrice").value;
  const price = Number(priceInput);
  const imageUrl = el("dlsAdminImage").value.trim();
  const description = el("dlsAdminDescription").value.trim();

  if (!name || !amount || priceInput === "" ||
      !Number.isFinite(price) || price <= 0) {
    el("dlsAdminMessage").textContent =
      "Veuillez entrer le nom, la quantité et un prix valide.";
    return;
  }

  if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
    el("dlsAdminMessage").textContent = "Lien photo invalide.";
    return;
  }

  const button = el("dlsAdminSave");
  button.disabled = true;

  try {
    await addDoc(collection(db,"dlsPackages"),{
      type,
      name,
      amount,
      price,
      imageUrl,
      description,
      active:true,
      createdAt:serverTimestamp(),
      updatedAt:serverTimestamp()
    });

    el("dlsAdminName").value = "";
    el("dlsAdminAmount").value = "";
    el("dlsAdminPrice").value = "";
    el("dlsAdminImage").value = "";
    el("dlsAdminDescription").value = "";

    el("dlsAdminMessage").textContent =
      "Pakè anrejistre avèk siksè !";
  } catch(error) {
    el("dlsAdminMessage").textContent =
      "Erreur : " + error.message;
  } finally {
    button.disabled = false;
  }
};

// ======================================
// DLS EDIT PACKAGE
// ======================================

async function editDlsPackage(item) {
  if (!isAdmin) return;

  const name = prompt("Nouvo non pakè :",item.name || "");
  if (name === null || !name.trim()) return;

  const amount = prompt("Nouvo kantite :",item.amount || "");
  if (amount === null || !amount.trim()) return;

  const priceText = prompt("Nouvo pri HTG :",String(item.price));
  if (priceText === null || priceText.trim() === "") return;

  const price = Number(priceText);

  if (!Number.isFinite(price) || price <= 0) {
    alert("Pri a pa valab.");
    return;
  }

  const imageUrl = prompt("Nouvo lyen foto :",item.imageUrl || "");
  if (imageUrl === null) return;

  if (imageUrl.trim() && !/^https?:\/\//i.test(imageUrl.trim())) {
    alert("Lyen foto a pa valab.");
    return;
  }

  const description = prompt("Nouvo deskripsyon :",item.description || "");
  if (description === null) return;

  try {
    await updateDoc(doc(db,"dlsPackages",item.id),{
      name:name.trim(),
      amount:amount.trim(),
      price,
      imageUrl:imageUrl.trim(),
      description:description.trim(),
      updatedAt:serverTimestamp()
    });

    alert("Pakè modifye avèk siksè !");
  } catch(error) {
    alert("Erreur : " + error.message);
  }
}

// ======================================
// DLS ACTIVATE / DEACTIVATE
// ======================================

async function toggleDlsPackage(item) {
  if (!isAdmin) return;

  try {
    await updateDoc(doc(db,"dlsPackages",item.id),{
      active:item.active === false,
      updatedAt:serverTimestamp()
    });
  } catch(error) {
    alert("Erreur : " + error.message);
  }
}

// ======================================
// DLS DELETE PACKAGE
// ======================================

async function deleteDlsPackage(item) {
  if (!isAdmin) return;

  if (!confirm("Ou vle efase pakè sa a nèt ?")) return;

  try {
    await deleteDoc(doc(db,"dlsPackages",item.id));
  } catch(error) {
    alert("Erreur : " + error.message);
  }
}

// ======================================
// DLS ADMIN PACKAGE LIST
// ======================================

function displayDlsAdminPackages() {
  const container = el("dlsAdminPackageList");
  if (!container || !isAdmin) return;

  container.replaceChildren();

  if (!dlsPackages.length) {
    container.textContent = "Pa gen pakè anrejistre pou kounye a.";
    return;
  }

  dlsPackages.forEach(item => {
    const card = document.createElement("div");
    card.className = "dls-card";

    const title = document.createElement("h4");
    title.textContent = item.name || "Pakè DLS";

    const info = document.createElement("p");
    info.textContent =
      (item.type || "") + " | " +
      (item.amount || "") + " | " +
      formatHTG(item.price);

    const status = document.createElement("p");
    status.textContent =
      item.active === false ? "Pa disponib" : "Disponib";

    status.style.color =
      item.active === false ? "#f87171" : "#4ade80";

    const edit = document.createElement("button");
    edit.textContent = "Modifier";
    edit.onclick = () => editDlsPackage(item);

    const toggle = document.createElement("button");
    toggle.textContent =
      item.active === false ? "Rendre disponible" : "Désactiver";
    toggle.onclick = () => toggleDlsPackage(item);

    const remove = document.createElement("button");
    remove.textContent = "Supprimer";
    remove.onclick = () => deleteDlsPackage(item);

    card.append(title,info,status,edit,toggle,remove);
    container.appendChild(card);
  });
}

// ======================================
// DLS SELECT PACKAGE FOR ORDER
// ======================================

el("dlsChoosePackage").onclick = () => {
  if (!currentUser) {
    el("dlsChooseMessage").textContent =
      "Connectez-vous pour commander.";
    return;
  }

  if (!selectedDlsPackage) return;

  const quantity = Math.max(
    1,
    Math.floor(Number(el("dlsBuyQuantity").value) || 1)
  );

  const total = selectedDlsPackage.price * quantity;

  el("gamixOrderService").value = selectedDlsPackage.type;

  el("gamixOrderPackage").value =
    selectedDlsPackage.name +
    " x " + quantity +
    " - Total : " + formatHTG(total);

  el("gamixOrderDetails").value =
    "Pakè : " + selectedDlsPackage.name +
    "\nQuantité : " + quantity +
    "\nPrix unitaire : " + formatHTG(selectedDlsPackage.price) +
    "\nTotal : " + formatHTG(total);

  el("dlsChooseMessage").textContent =
    "Pakè a ajoute nan fòm kòmand lan. Mete referans NatCash ou epi voye kòmand lan.";

  el("gamixOrderService").scrollIntoView({
    behavior:"smooth",
    block:"center"
  });
};

// ======================================
// DLS FIRESTORE LISTENER
// ======================================

function loadDlsPackages() {
  if (stopDlsPackages) stopDlsPackages();

  stopDlsPackages = onSnapshot(
    collection(db,"dlsPackages"),
    snapshot => {
      dlsPackages = snapshot.docs.map(packageDoc => ({
        id:packageDoc.id,
        ...packageDoc.data()
      }));

      displayDlsCustomerPackages();
      displayDlsAdminPackages();
    },
    error => {
      el("dlsCustomerPackages").textContent =
        "Erreur de chargement : " + error.message;
    }
  );
}

// ======================================
// SEND ORDER
// ======================================

el("gamixSendOrder").onclick = async () => {
  if (!currentUser) {
    el("gamixOrderMessage").textContent = "Connectez-vous d'abord.";
    return;
  }

  const service = el("gamixOrderService").value;
  const packageDetails = el("gamixOrderPackage").value.trim();
  const details = el("gamixOrderDetails").value.trim();
  const reference = el("gamixOrderReference").value.trim();

  if (!service || !packageDetails || !details || !reference) {
    el("gamixOrderMessage").textContent = "Veuillez remplir tous les champs.";
    return;
  }

  const button = el("gamixSendOrder");
  button.disabled = true;

  try {
    await addDoc(collection(db,"orders"),{
      userId:currentUser.uid,
      email:currentUser.email || "",
      service,
      packageDetails,
      details,
      transactionReference:reference,
      status:"pending",
      createdAt:serverTimestamp()
    });

    el("gamixOrderService").value = "";
    el("gamixOrderPackage").value = "";
    el("gamixOrderDetails").value = "";
    el("gamixOrderReference").value = "";

    el("gamixOrderMessage").textContent =
      "Commande envoyée ! En attente de vérification.";
  } catch(error) {
    el("gamixOrderMessage").textContent = "Erreur : " + error.message;
  } finally {
    button.disabled = false;
  }
};

// ======================================
// CUSTOMER ORDERS
// ======================================

function loadMyOrders(user) {
  const container = el("gamixMyOrders");
  if (!container) return;

  if (stopMyOrders) stopMyOrders();

  const myQuery = query(
    collection(db,"orders"),
    where("userId","==",user.uid)
  );

  stopMyOrders = onSnapshot(myQuery,snapshot => {
    container.replaceChildren();

    if (snapshot.empty) {
      container.textContent = "Aucune commande pour le moment.";
      return;
    }

    snapshot.forEach(orderDoc => {
      const data = orderDoc.data();
      const card = document.createElement("div");
      card.className = "order-card";

      const title = document.createElement("h4");
      title.textContent = data.service || "Commande";

      const details = document.createElement("p");
      details.style.whiteSpace = "pre-line";
      details.textContent =
        "Pakè : " + (data.packageDetails || "") +
        "\nDétails : " + (data.details || "");

      const status = document.createElement("p");
      status.className = "order-status";

      status.textContent =
        data.status === "approved"
          ? "Commande acceptée"
          : data.status === "rejected"
            ? "Commande refusée"
            : "En attente de vérification";

      card.append(title,details,status);
      container.appendChild(card);
    });
  },error => {
    container.textContent = "Erreur : " + error.message;
  });
}

// ======================================
// ADMIN ORDERS
// ======================================

const adminOrdersArea = document.createElement("div");

adminOrdersArea.innerHTML = `
<hr>
<h3>📦 Gestion des commandes GAMIX</h3>
<div id="gamixAdminOrders">Chargement...</div>
`;

el("admin-area").appendChild(adminOrdersArea);

function loadAdminOrders(user) {
  const container = el("gamixAdminOrders");

  if (!user || user.uid !== ADMIN_UID || !container) return;

  if (stopAdminOrders) stopAdminOrders();

  stopAdminOrders = onSnapshot(collection(db,"orders"),snapshot => {
    container.replaceChildren();

    if (snapshot.empty) {
      container.textContent = "Aucune commande reçue.";
      return;
    }

    snapshot.forEach(orderDoc => {
      const data = orderDoc.data();
      const id = orderDoc.id;
      const card = document.createElement("div");
      card.className = "order-card";

      const title = document.createElement("h4");
      title.textContent = data.service || "Commande";

      const details = document.createElement("p");
      details.style.whiteSpace = "pre-line";
      details.textContent =
        "Client : " + (data.email || "") +
        "\nPakè : " + (data.packageDetails || "") +
        "\nDétails : " + (data.details || "") +
        "\nRéférence NatCash : " + (data.transactionReference || "") +
        "\nStatut : " + (data.status || "pending");

      card.append(title,details);

      if (data.status === "pending") {
        const approve = document.createElement("button");
        approve.textContent = "Accepter";

        approve.onclick = async () => {
          if (!confirm("As-tu vérifié le paiement et la commande ?")) return;

          try {
            await updateDoc(doc(db,"orders",id),{
              status:"approved",
              reviewedAt:serverTimestamp()
            });
          } catch(error) {
            alert("Erreur : " + error.message);
          }
        };

        const reject = document.createElement("button");
        reject.textContent = "Refuser";

        reject.onclick = async () => {
          if (!confirm("Refuser cette commande ?")) return;

          try {
            await updateDoc(doc(db,"orders",id),{
              status:"rejected",
              reviewedAt:serverTimestamp()
            });
          } catch(error) {
            alert("Erreur : " + error.message);
          }
        };

        card.append(approve,reject);
      }

      container.appendChild(card);
    });
  },error => {
    container.textContent = "Erreur : " + error.message;
  });
}

// ======================================
// AUTH STATE
// ======================================

onAuthStateChanged(auth,async user => {
  currentUser = user;
  currentRole = null;
  isAdmin = false;

  if (stopProducts) {
    stopProducts();
    stopProducts = null;
  }

  if (stopRegistrations) {
    stopRegistrations();
    stopRegistrations = null;
  }

  if (stopMyRegistration) {
    stopMyRegistration();
    stopMyRegistration = null;
  }

  if (stopMyOrders) {
    stopMyOrders();
    stopMyOrders = null;
  }

  if (stopAdminOrders) {
    stopAdminOrders();
    stopAdminOrders = null;
  }

  if (stopDlsPackages) {
    stopDlsPackages();
    stopDlsPackages = null;
  }

  if (user) {
    el("auth-form").hidden = true;
    el("user-panel").hidden = false;

    el("welcome").textContent =
      "Bienvenue " + (user.displayName || user.email);

    await loadPublicPaymentNumber();

    watchMyLeagueRegistration(user);
    loadMyOrders(user);
    loadDlsPackages();

    try {
      const profile = await getDoc(doc(db,"users",user.uid));

      if (profile.exists()) {
        currentRole = profile.data().role;
      }

      el("seller-form").hidden =
        !["seller","both"].includes(currentRole);

      isAdmin = user.uid === ADMIN_UID;
      el("admin-area").hidden = !isAdmin;

      if (isAdmin) {
        await loadPaymentNumbers();
        await loadSiteAppearance();

        displayAdminRegistrations();
        loadAdminOrders(user);
        displayDlsAdminPackages();
      }
    } catch(error) {
      el("seller-form").hidden = true;
      accountMessage("Erreur de chargement : " + error.message);
    }
  } else {
    el("auth-form").hidden = false;
    el("user-panel").hidden = true;
    el("admin-area").hidden = true;
    el("seller-form").hidden = true;
  }

  displayProducts();
  displayApprovedTeams();
});
