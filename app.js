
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
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// =============================
// GAMIX ACCOUNT
// =============================

const account = document.getElementById("compte");

const section = document.createElement("section");
section.id = "gamix-account";

section.innerHTML = `
<style>
#gamix-account .account-box,
#gamix-shop .shop-box {
 background:#14243a;
 padding:20px;
 border-radius:14px;
 max-width:600px;
 margin:20px auto;
 color:white;
}

#gamix-account input,
#gamix-account select,
#gamix-shop input,
#gamix-shop textarea,
#gamix-shop select {
 width:100%;
 padding:12px;
 margin:7px 0;
 border-radius:7px;
 border:1px solid #456;
 background:white;
 color:#111;
 box-sizing:border-box;
}

#gamix-shop textarea {
 min-height:90px;
}

#gamix-account button,
#gamix-shop button {
 margin:5px;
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
 padding:10px;
 background:#263e5d;
}

#gamix-account .status,
#gamix-shop .status {
 color:#38bdf8;
 overflow-wrap:anywhere;
}

#gamix-shop .product-card {
 background:#14243a;
 border:1px solid #263e5d;
 border-radius:12px;
 padding:15px;
 margin:12px auto;
 max-width:600px;
 color:white;
}

#gamix-shop .product-card h3 {
 color:#38bdf8;
}

#gamix-shop .product-price {
 color:#38bdf8;
 font-weight:bold;
}

/* =============================
   GAMIX WALLET
============================= */

#gamix-wallet {
 background:#0b1b30;
 border:1px solid #263e5d;
 border-radius:14px;
 padding:18px;
 margin:20px auto;
 max-width:600px;
 color:white;
}

#gamix-wallet .wallet-card {
 background:#142f4d;
 padding:20px;
 border-radius:12px;
 text-align:center;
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
 box-sizing:border-box;
}

#gamix-wallet button {
 width:100%;
 padding:12px;
 border:0;
 border-radius:8px;
 background:#334155;
 color:white;
 margin:8px 0;
}

#gamix-wallet button:disabled {
 opacity:0.6;
 cursor:not-allowed;
}

#gamix-wallet .wallet-info {
 background:#14243a;
 border-radius:10px;
 padding:12px;
 margin-top:12px;
}

#gamix-wallet .wallet-info p {
 margin:8px 0;
}
</style>

<div class="account-box">
<h2>🎮 GAMIX - Espace membre</h2>

<div id="auth-form">

<h3>Créer un compte</h3>
<input id="fullName" placeholder="Nom complet">
<input id="email" type="email" placeholder="Adresse e-mail">

<div class="password-box">
<input id="password" type="password"
placeholder="Créer un mot de passe">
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
<input id="loginPassword" type="password"
placeholder="Mot de passe">
<button class="eye" id="showLoginPassword" type="button">👁️</button>
</div>

<button id="login" type="button">Connexion</button>
<button id="reset" type="button">Mot de passe oublié ?</button>
</div>

<div id="user-panel" hidden>
<h3 id="welcome"></h3>
<p>Bienvenue dans votre espace GAMIX.</p>

<!-- GAMIX WALLET -->

<div id="gamix-wallet">

<h3>💳 GAMIX WALLET</h3>

<div class="wallet-card">
<p>Mon solde disponible</p>
<h2>0 HTG</h2>
<p class="wallet-status">
Wallet en préparation — aucun paiement actif.
</p>
</div>

<div class="wallet-info">
<h3>➕ Recharger mon compte</h3>

<input
type="number"
id="walletAmount"
min="100"
placeholder="Montant à recharger (HTG)"
>

<button type="button" disabled>
Recharger mon Wallet
</button>

<p class="wallet-status">
Les rechages seront activés après connexion
à un service de paiement sécurisé.
</p>
</div>

<div class="wallet-info">
<h3>🏆 GAMIX DLS LEAGUE</h3>

<p>Frè d'inscription : <strong>500 HTG</strong></p>

<button type="button" disabled>
Payer l'inscription
</button>

<p class="wallet-status">
Le paiement sera activé après configuration
du système de transactions sécurisé.
</p>
</div>

<div class="wallet-info">
<h3>📜 Historique des transactions</h3>
<p>Aucune transaction pour le moment.</p>
</div>

</div>

<div id="admin-area" hidden>
<hr>
<h3>🛡️ GAMIX Administration</h3>
<p>Accès administrateur autorisé.</p>
</div>

<button id="logout" type="button">Déconnexion</button>
</div>

<p class="status" id="accountMessage"></p>
</div>
`;

if (account) {
 account.appendChild(section);
} else {
 document.body.appendChild(section);
}

const el = id => document.getElementById(id);

const message = text => {
 el("accountMessage").textContent = text;
};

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

// =============================
// CREATE ACCOUNT
// =============================

el("register").onclick = async () => {
 const name = el("fullName").value.trim();
 const email = el("email").value.trim();
 const password = el("password").value;
 const role = el("role").value;

 if (!name || !email || !password) {
  message("Veuillez remplir tous les champs.");
  return;
 }

 if (password.length < 6) {
  message("Le mot de passe doit contenir au moins 6 caractères.");
  return;
 }

 try {
  const result = await createUserWithEmailAndPassword(
   auth, email, password
  );

  await updateProfile(result.user, {displayName:name});

  await setDoc(doc(db, "users", result.user.uid), {
   name,
   email,
   role,
   createdAt:serverTimestamp()
  });

  message("Compte créé avec succès !");
 } catch(error) {
  message("Erreur : " + error.message);
 }
};

// =============================
// LOGIN
// =============================

el("login").onclick = async () => {
 try {
  await signInWithEmailAndPassword(
   auth,
   el("loginEmail").value.trim(),
   el("loginPassword").value
  );

  message("Connexion réussie !");
 } catch(error) {
  message("Erreur : " + error.message);
 }
};

// =============================
// PASSWORD RESET
// =============================

el("reset").onclick = async () => {
 const email = el("loginEmail").value.trim();

 if (!email) {
  message("Entrez votre adresse e-mail.");
  return;
 }

 try {
  await sendPasswordResetEmail(auth, email);
  message("Consultez votre boîte e-mail.");
 } catch(error) {
  message("Erreur : " + error.message);
 }
};

// =============================
// LOGOUT
// =============================

el("logout").onclick = async () => {
 try {
  await signOut(auth);
  message("Vous êtes déconnecté.");
 } catch(error) {
  message("Erreur : " + error.message);
 }
};

// =============================
// GAMIX SHOP
// =============================

const shop = document.createElement("section");
shop.id = "gamix-shop";

shop.innerHTML = `
<h2 class="section-title">🛒 GAMIX - Publier un produit</h2>

<div class="shop-box" id="seller-form" hidden>
<h3>Ajouter un produit</h3>

<input id="productName" placeholder="Nom du produit">

<textarea id="productDescription"
placeholder="Description du produit"></textarea>

<input id="productPrice" type="number"
min="0" step="0.01" placeholder="Prix du produit">

<select id="productCategory">
<option value="">Choisir une catégorie</option>
<option value="console">Consoles</option>
<option value="accessory">Accessoires</option>
<option value="pc">PC Gaming</option>
<option value="game">Jeux vidéo</option>
<option value="other">Autres</option>
</select>

<button id="publishProduct" type="button">
Publier le produit
</button>

<p class="status" id="shopMessage"></p>
</div>

<h2 class="section-title">🎮 Produits disponibles</h2>
<div id="publishedProducts"></div>
`;

const boutique = document.getElementById("boutique");

if (boutique) {
 boutique.appendChild(shop);
} else {
 document.body.appendChild(shop);
}

const shopMessage = text => {
 el("shopMessage").textContent = text;
};

let currentUser = null;
let currentRole = null;
let stopProducts = null;

// =============================
// PUBLISH PRODUCT
// =============================

el("publishProduct").onclick = async () => {
 if (!currentUser || !["seller","both"].includes(currentRole)) {
  shopMessage("Vous devez avoir un compte vendeur.");
  return;
 }

 const name = el("productName").value.trim();
 const description = el("productDescription").value.trim();
 const price = Number(el("productPrice").value);
 const category = el("productCategory").value;

 if (!name || !description || !category ||
     el("productPrice").value === "" ||
     !Number.isFinite(price) || price < 0) {
  shopMessage("Veuillez remplir correctement tous les champs.");
  return;
 }

 try {
  await addDoc(collection(db, "products"), {
   name,
   description,
   price,
   category,
   sellerId:currentUser.uid,
   createdAt:serverTimestamp()
  });

  el("productName").value = "";
  el("productDescription").value = "";
  el("productPrice").value = "";
  el("productCategory").value = "";

  shopMessage("Produit publié avec succès !");
 } catch(error) {
  shopMessage("Erreur : " + error.message);
 }
};

// =============================
// DISPLAY PRODUCTS
// =============================

function displayProducts() {
 const container = el("publishedProducts");
 container.replaceChildren();

 if (stopProducts) stopProducts();

 stopProducts = onSnapshot(
  collection(db, "products"),
  snapshot => {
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

    const title = document.createElement("h3");
    title.textContent = product.name || "Produit";

    const description = document.createElement("p");
    description.textContent = product.description || "";

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = "Prix : " + product.price;

    const category = document.createElement("p");
    category.textContent = "Catégorie : " + product.category;

    card.append(title, description, price, category);

    if (currentUser &&
        product.sellerId === currentUser.uid) {

     const edit = document.createElement("button");
     edit.textContent = "Modifier";

     edit.onclick = async () => {
      const newName = prompt("Nouveau nom :", product.name);
      if (newName === null || !newName.trim()) return;

      const newDescription = prompt(
       "Nouvelle description :", product.description
      );
      if (newDescription === null || !newDescription.trim()) return;

      const newPrice = prompt("Nouveau prix :", product.price);
      if (newPrice === null || newPrice.trim() === "") return;

      const parsedPrice = Number(newPrice);

      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
       alert("Prix invalide.");
       return;
      }

      try {
       await updateDoc(doc(db, "products", id), {
        name:newName.trim(),
        description:newDescription.trim(),
        price:parsedPrice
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
       await deleteDoc(doc(db, "products", id));
      } catch(error) {
       alert("Erreur : " + error.message);
      }
     };

     card.append(edit, remove);
    }

    container.appendChild(card);
   });
  },
  error => {
   container.textContent = "Erreur : " + error.message;
  }
 );
}

// =============================
// AUTH STATE
// =============================

onAuthStateChanged(auth, async user => {
 currentUser = user;
 currentRole = null;

 if (stopProducts) {
  stopProducts();
  stopProducts = null;
 }

 if (user) {
  el("auth-form").hidden = true;
  el("user-panel").hidden = false;

  el("welcome").textContent =
   "Bienvenue " + (user.displayName || user.email);

  try {
   const profile = await getDoc(doc(db, "users", user.uid));

   if (profile.exists()) {
    currentRole = profile.data().role;
   }

   el("seller-form").hidden =
    !["seller","both"].includes(currentRole);

   const token = await user.getIdTokenResult(true);
   el("admin-area").hidden = token.claims.admin !== true;

  } catch(error) {
   el("seller-form").hidden = true;
   message("Erreur de chargement du compte : " + error.message);
  }

 } else {
  el("auth-form").hidden = false;
  el("user-panel").hidden = true;
  el("admin-area").hidden = true;
  el("seller-form").hidden = true;
 }

 displayProducts();
});
