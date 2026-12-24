
import {
  collection,
  addDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

export function initDlsPackages({ db, getUser, isAdmin }) {
  const orderArea = document.getElementById("gamix-orders");
  const adminArea = document.getElementById("admin-area");

  if (!orderArea || !adminArea) return;

  // ESPAS KLIYAN
  const customerArea = document.createElement("div");
  customerArea.id = "dls-customer-packages";
  customerArea.innerHTML = `
    <style>
      #dls-customer-packages,#dls-admin-packages {color:white}
      #dls-customer-packages .dls-card,
      #dls-admin-packages .dls-card {
        background:#142f4d;
        border:1px solid #263e5d;
        border-radius:13px;
        padding:14px;
        margin:12px 0;
      }
      #dls-customer-packages img,
      #dls-admin-packages img {
        width:100%;
        max-height:220px;
        object-fit:cover;
        border-radius:10px;
      }
      #dls-customer-packages input,
      #dls-admin-packages input,
      #dls-admin-packages textarea,
      #dls-admin-packages select {
        width:100%;
        box-sizing:border-box;
        padding:12px;
        margin:7px 0;
        border-radius:7px;
        color:#111;
        background:white;
      }
      #dls-customer-packages button,
      #dls-admin-packages button {
        background:#0284c7;
        color:white;
        border:0;
        padding:11px 14px;
        border-radius:7px;
        margin:5px 3px;
      }
      #dls-customer-packages .price {
        color:#38bdf8;
        font-weight:bold;
        font-size:19px;
      }
    </style>

    <div class="dls-card">
      <h2>🎮 GAMIX DLS STORE</h2>
      <p>Coins, Diamonds ak Season Pass.</p>
      <div id="dlsPackageList">Chargement des pakè yo...</div>
    </div>

    <div class="dls-card" id="dlsSelectedPackage" hidden>
      <h3 id="dlsSelectedName"></h3>
      <p id="dlsSelectedDescription"></p>
      <p class="price" id="dlsSelectedPrice"></p>
      <label>Konbyen pakè ou vle?</label>
      <input id="dlsQuantity" type="number" min="1" step="1" value="1">
      <p id="dlsTotal" class="price"></p>
      <button id="dlsAddToOrder" type="button">
        Chwazi pakè sa a
      </button>
      <p id="dlsSelectionMessage"></p>
    </div>
  `;

  orderArea.prepend(customerArea);

  // ESPAS ADMIN
  const adminPanel = document.createElement("div");
  adminPanel.id = "dls-admin-packages";
  adminPanel.innerHTML = `
    <hr>
    <h3>🎮 Administrasyon DLS Store</h3>
    <div class="dls-card">
      <h4>Ajoute yon nouvo pakè</h4>

      <label>Kalite pwodwi</label>
      <select id="dlsType">
        <option value="DLS Coins">DLS Coins</option>
        <option value="DLS Diamonds">DLS Diamonds</option>
        <option value="DLS Season Pass">DLS Season Pass</option>
      </select>

      <label>Non pakè a</label>
      <input id="dlsName" placeholder="Egzanp: 1000 Coins">

      <label>Kantite Coins / Diamonds / detay Pass</label>
      <input id="dlsAmount" placeholder="Egzanp: 1000 Coins">

      <label>Pri an HTG</label>
      <input id="dlsPrice" type="number" min="0" step="1"
        placeholder="Mete pri a">

      <label>Lyen foto pwodwi a</label>
      <input id="dlsImage" type="url"
        placeholder="https://...">

      <label>Deskripsyon ak detay</label>
      <textarea id="dlsDescription"
        placeholder="Ekri detay pakè a..."></textarea>

      <button id="dlsSavePackage" type="button">
        Enregistrer le pakè
      </button>
      <p id="dlsAdminMessage"></p>
    </div>

    <h4>Pakè ki deja anrejistre</h4>
    <div id="dlsAdminList">Chargement...</div>
  `;

  adminArea.appendChild(adminPanel);

  // SELEKSYON AK KALKIL
  let selectedPackage = null;
  let packages = [];

  const money = value =>
    Number(value || 0).toLocaleString("fr-FR") + " HTG";

  function calculateTotal() {
    if (!selectedPackage) return;

    const quantity = Math.max(
      1,
      Math.floor(Number(document.getElementById("dlsQuantity").value) || 1)
    );

    document.getElementById("dlsQuantity").value = quantity;

    document.getElementById("dlsTotal").textContent =
      "Total : " + money(selectedPackage.price * quantity);
  }

  function selectPackage(item) {
    selectedPackage = item;

    document.getElementById("dlsSelectedPackage").hidden = false;
    document.getElementById("dlsSelectedName").textContent =
      item.name || "Pakè DLS";

    document.getElementById("dlsSelectedDescription").textContent =
      item.description || "";

    document.getElementById("dlsSelectedPrice").textContent =
      "Pri inite : " + money(item.price);

    document.getElementById("dlsQuantity").value = 1;
    calculateTotal();

    document.getElementById("dlsSelectionMessage").textContent = "";
  }

  document.getElementById("dlsQuantity").oninput = calculateTotal;

  document.getElementById("dlsAddToOrder").onclick = () => {
    if (!selectedPackage) return;

    const user = getUser();

    if (!user) {
      document.getElementById("dlsSelectionMessage").textContent =
        "Connectez-vous pour commander.";
      return;
    }

    const quantity = Math.max(
      1,
      Math.floor(Number(document.getElementById("dlsQuantity").value) || 1)
    );

    const total = selectedPackage.price * quantity;

    document.getElementById("gamixOrderService").value =
      selectedPackage.type;

    document.getElementById("gamixOrderPackage").value =
      selectedPackage.name + " x " + quantity +
      " — Total : " + money(total);

    document.getElementById("gamixOrderDetails").value =
      "Pakè : " + selectedPackage.name +
      "\nKantite : " + quantity +
      "\nPri inite : " + money(selectedPackage.price) +
      "\nTotal : " + money(total);

    document.getElementById("dlsSelectionMessage").textContent =
      "Pakè a ajoute nan kòmand ou. Mete referans NatCash ou epi voye kòmand lan.";

    document.getElementById("gamixOrderService").scrollIntoView({
      behavior:"smooth",
      block:"center"
    });
  };

  // AFFICHE PAKÈ YO POU KLIYAN
  function displayCustomerPackages() {
    const container = document.getElementById("dlsPackageList");
    container.replaceChildren();

    const activePackages = packages.filter(item => item.active !== false);

    if (!activePackages.length) {
      container.textContent = "Pa gen pakè disponib pou kounye a.";
      return;
    }

    activePackages.forEach(item => {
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
      amount.textContent = "Kantite : " + (item.amount || "Non précisé");

      const price = document.createElement("p");
      price.className = "price";
      price.textContent = money(item.price);

      const description = document.createElement("p");
      description.textContent = item.description || "";

      const button = document.createElement("button");
      button.textContent = "Voir détails / Commander";
      button.onclick = () => selectPackage(item);

      card.append(type,name,amount,price,description,button);
      container.appendChild(card);
    });
  }

  // ADMIN: AJOUTE PAKÈ
  document.getElementById("dlsSavePackage").onclick = async () => {
    if (!isAdmin()) {
      alert("Accès administrateur refusé.");
      return;
    }

    const type = document.getElementById("dlsType").value;
    const name = document.getElementById("dlsName").value.trim();
    const amount = document.getElementById("dlsAmount").value.trim();
    const priceInput = document.getElementById("dlsPrice").value;
    const price = Number(priceInput);
    const imageUrl = document.getElementById("dlsImage").value.trim();
    const description =
      document.getElementById("dlsDescription").value.trim();

    const message = document.getElementById("dlsAdminMessage");

    if (!name || !amount || priceInput === "" ||
        !Number.isFinite(price) || price <= 0) {
      message.textContent = "Mete non, kantite ak yon pri ki valab.";
      return;
    }

    if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
      message.textContent = "Lyen foto a dwe kòmanse ak https:// oswa http://";
      return;
    }

    try {
      await addDoc(collection(db,"dlsPackages"), {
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

      document.getElementById("dlsName").value = "";
      document.getElementById("dlsAmount").value = "";
      document.getElementById("dlsPrice").value = "";
      document.getElementById("dlsImage").value = "";
      document.getElementById("dlsDescription").value = "";

      message.textContent = "Pakè a anrejistre avèk siksè!";
    } catch(error) {
      message.textContent = "Erreur : " + error.message;
    }
  };

  // ADMIN: LIS, MODIFYE, EFASE
  function displayAdminPackages() {
    const container = document.getElementById("dlsAdminList");
    if (!isAdmin()) return;

    container.replaceChildren();

    if (!packages.length) {
      container.textContent = "Pa gen pakè anrejistre.";
      return;
    }

    packages.forEach(item => {
      const card = document.createElement("div");
      card.className = "dls-card";

      const title = document.createElement("h4");
      title.textContent = item.name || "Pakè";

      const info = document.createElement("p");
      info.textContent =
        (item.type || "") + " | " +
        (item.amount || "") + " | " +
        money(item.price);

      const edit = document.createElement("button");
      edit.textContent = "Modifier";

      edit.onclick = async () => {
        const name = prompt("Nouvo non :",item.name || "");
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

        if (imageUrl.trim() &&
            !/^https?:\/\//i.test(imageUrl.trim())) {
          alert("Lyen foto a pa valab.");
          return;
        }

        const description = prompt(
          "Nouvo deskripsyon :",item.description || ""
        );
        if (description === null) return;

        try {
          await updateDoc(doc(db,"dlsPackages",item.id), {
            name:name.trim(),
            amount:amount.trim(),
            price,
            imageUrl:imageUrl.trim(),
            description:description.trim(),
            updatedAt:serverTimestamp()
          });

          alert("Pakè modifye avèk siksè.");
        } catch(error) {
          alert("Erreur : " + error.message);
        }
      };

      const toggle = document.createElement("button");
      toggle.textContent =
        item.active === false ? "Rendre disponible" : "Désactiver";

      toggle.onclick = async () => {
        try {
          await updateDoc(doc(db,"dlsPackages",item.id), {
            active:item.active === false,
            updatedAt:serverTimestamp()
          });
        } catch(error) {
          alert("Erreur : " + error.message);
        }
      };

      const remove = document.createElement("button");
      remove.textContent = "Supprimer";

      remove.onclick = async () => {
        if (!confirm("Ou vle efase pakè sa a nèt?")) return;

        try {
          await deleteDoc(doc(db,"dlsPackages",item.id));
        } catch(error) {
          alert("Erreur : " + error.message);
        }
      };

      card.append(title,info,edit,toggle,remove);
      container.appendChild(card);
    });
  }

  // PAKÈ YO RETE ANREJISTRE NAN FIRESTORE
  onSnapshot(collection(db,"dlsPackages"), snapshot => {
    packages = snapshot.docs.map(packageDoc => ({
      id:packageDoc.id,
      ...packageDoc.data()
    }));

    displayCustomerPackages();
    displayAdminPackages();
  }, error => {
    document.getElementById("dlsPackageList").textContent =
      "Erreur : " + error.message;
  });
}
