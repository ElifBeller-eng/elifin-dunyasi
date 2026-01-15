/* ============================
   0) FIREBASE MODÜLLERİ
============================ */
import { db, storage } from "./firebase.js";

import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  deleteDoc,
  getDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

import {
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";


/* ============================
   KATEGORİ BAŞLIKLARI
============================ */
const categoryTitles = {
  gezi: "🌍 Gezi",
  muzik: "🎵 Müzik",
  film: "🎬 Film",
  gunluk: "📔 Günlük"
};


/* ============================
   1) İLK YAZI (LocalStorage)
============================ */
let comments = JSON.parse(localStorage.getItem("comments")) || [];

const likeBtn = document.getElementById("likeBtn");
const likeCountSpan = document.getElementById("likeCount");

let likeCount = Number(localStorage.getItem("likeCount")) || 0;
likeCountSpan.textContent = `${likeCount} Beğeni`;

likeBtn.addEventListener("click", () => {
  if (localStorage.getItem("alreadyLiked")) {
    alert("Bu gönderiyi zaten beğendin 💗");
    return;
  }

  likeCount++;
  likeCountSpan.textContent = `${likeCount} Beğeni`;
  localStorage.setItem("likeCount", likeCount);
  localStorage.setItem("alreadyLiked", "true");
});


/* ============================
   2) İLK YAZI – YORUM
============================ */
const commentInput = document.getElementById("commentInput");
const commentBtn = document.getElementById("commentBtn");
const commentList = document.getElementById("commentList");
const username = document.getElementById("username");

commentBtn.addEventListener("click", () => {
  const commentText = commentInput.value.trim();

  if (commentText === "") return alert("Yorum boş olamaz!");

  const fullComment = `${username.value || "Anonim"}: ${commentText}`;

  const li = document.createElement("li");
  li.textContent = fullComment;
  commentList.appendChild(li);

  comments.push(fullComment);
  localStorage.setItem("comments", JSON.stringify(comments));

  commentInput.value = "";
});


/* ============================
   3) ADMIN LOGIN
============================ */
const loginBtn = document.getElementById("loginBtn");
const password = document.getElementById("password");
const loginMessage = document.getElementById("loginMessage");

loginBtn.addEventListener("click", () => {
  const user = username.value.trim();
  const pass = password.value.trim();

  if (user === "" || pass === "") {
    loginMessage.textContent = "⚠️ Kullanıcı adı ve şifre boş olamaz!";
    loginMessage.style.color = "red";
    return;
  }

  if (user === "Elif" && pass === "1234") {
    loginMessage.textContent = `Hoş geldin, ${user}! 🌸`;
    loginMessage.style.color = "green";

    document.querySelector(".admin-panel").style.display = "block";
    document.querySelector(".login-section").style.display = "none";

    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  } else {
    loginMessage.textContent = "❌ Hatalı kullanıcı adı veya şifre!";
    loginMessage.style.color = "red";
  }
});


/* ============================
   4) TEMA
============================ */
const themeToggle = document.getElementById("themeToggle");
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");

  themeToggle.textContent =
    document.body.classList.contains("dark-mode")
      ? "☀️ Açık Tema"
      : "🌙 Karanlık Tema";
});


/* ============================
   5) KATEGORİ SEÇİMİ
============================ */
const categoryPosts = document.getElementById("categoryPosts");
const categoryButtons = document.querySelectorAll(".category-btn");
let currentCategory = null;

categoryButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    categoryButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    currentCategory = btn.dataset.category;
    console.log("Aktif kategori:", currentCategory);
    loadPostsFromFirestore();
  });
});


/* ============================
   6) FOTOĞRAF ÖNİZLEME
============================ */
const imageInput = document.getElementById("imageInput");
const previewImage = document.getElementById("previewImage");

imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = () => {
      previewImage.src = reader.result;
      previewImage.style.display = "block";
    };
    reader.readAsDataURL(file);
  } else previewImage.style.display = "none";
});


/* ============================
   7) GÖNDERİ EKLEME (Firestore)
============================ */
const addPostBtn = document.getElementById("addPostBtn");
const newPostInput = document.getElementById("newPostInput");
const newPostDescription = document.getElementById("newPostDescription");
const categorySelect = document.getElementById("categorySelect");

addPostBtn.addEventListener("click", async () => {
  const title = newPostInput.value.trim();
  const text = newPostDescription.value.trim();
  const category = categorySelect.value;
  const file = imageInput.files[0];

  if (title === "" || text === "") {
    alert("Başlık ve açıklama boş olamaz!");
    return;
  }

  try {
    let imageUrl = "";

    if (file) {
      const storageRef = ref(
        storage,
        "postImages/" + Date.now() + "_" + file.name
      );
      await uploadBytes(storageRef, file);
      imageUrl = await getDownloadURL(storageRef);
      console.log("Resim yüklendi, URL:", imageUrl);
    }

    const docRef = await addDoc(collection(db, "posts"), {
      title,
      text,
      category,
      imageUrl,
      likes: 0,
      createdAt: new Date()
    });

    console.log("Gönderi kaydedildi, id:", docRef.id);
    alert("Gönderi yüklendi!");

    newPostInput.value = "";
    newPostDescription.value = "";
    imageInput.value = "";
    previewImage.style.display = "none";

    if (currentCategory === category) {
      loadPostsFromFirestore();
    }
  } catch (err) {
    console.error("Gönderi eklenirken hata:", err);
    alert("Gönderi eklenirken hata oluştu: " + err.message);
  }
});


/* ============================
   8) GÖNDERİLERİ LİSTELEME
============================ */
async function loadPostsFromFirestore() {
  if (!currentCategory) return;

  try {
    const q = query(
      collection(db, "posts"),
      where("category", "==", currentCategory)
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      categoryPosts.innerHTML = "<p>Bu kategoride henüz paylaşım yok.</p>";
      return;
    }

    let html = `<h3>${categoryTitles[currentCategory]}</h3>`;

    snapshot.forEach((docSnap) => {
      const p = docSnap.data();
      const id = docSnap.id;

      html += `
        <div class="category-post" data-id="${id}">
          ${p.imageUrl ? `<img src="${p.imageUrl}" style="max-width:150px;">` : ""}
          <h4>${p.title}</h4>
          <p>${p.text}</p>

          <button class="like-btn" data-id="${id}">❤️ Beğen</button>
          <span class="like-count" id="like-${id}">${p.likes || 0} Beğeni</span>

          <div class="comments">
            <ul id="comments-${id}"></ul>
            <textarea class="comment-input" id="commentInput-${id}" placeholder="Yorum yaz..."></textarea>
            <button class="add-comment-btn" data-id="${id}">Yorumu Gönder</button>
          </div>
        </div>
      `;
    });

    categoryPosts.innerHTML = html;

    snapshot.forEach((docSnap) => loadComments(docSnap.id));
  } catch (err) {
    console.error("Gönderiler yüklenirken hata:", err);
    alert("Gönderiler yüklenirken hata oluştu: " + err.message);
  }
}


/* ============================
   9) YORUMLARI YÜKLEME
============================ */
async function loadComments(postId) {
  try {
    const commentsRef = collection(db, "posts", postId, "comments");
    const snapshot = await getDocs(commentsRef);

    const list = document.getElementById(`comments-${postId}`);
    if (!list) return;

    list.innerHTML = "";

    snapshot.forEach((c) => {
      const data = c.data();

      list.innerHTML += `
        <li>
          <strong>${data.username}:</strong> ${data.comment}
          <button class="delete-comment" data-post="${postId}" data-id="${c.id}">❌</button>
        </li>
      `;
    });
  } catch (err) {
    console.error("Yorumlar yüklenirken hata:", err);
  }
}


/* ============================
   10) YORUM EKLE / SİL / BEĞEN
============================ */
document.addEventListener("click", async (e) => {
  try {
    // YORUM EKLE
    if (e.target.classList.contains("add-comment-btn")) {
      const postId = e.target.dataset.id;
      const input = document.getElementById(`commentInput-${postId}`);
      const commentText = input.value.trim();

      if (!commentText) return alert("Yorum boş olamaz!");

      await addDoc(collection(db, "posts", postId, "comments"), {
        username: username.value || "Anonim",
        comment: commentText,
        createdAt: new Date()
      });

      input.value = "";
      loadComments(postId);
    }

    // YORUM SİL
    if (e.target.classList.contains("delete-comment")) {
      const postId = e.target.dataset.post;
      const commentId = e.target.dataset.id;

      if (!confirm("Yorumu silmek istediğine emin misin?")) return;

      await deleteDoc(doc(db, "posts", postId, "comments", commentId));
      loadComments(postId);
    }

    // BEĞEN
    if (e.target.classList.contains("like-btn")) {
      const postId = e.target.dataset.id;
      const postRef = doc(db, "posts", postId);
      const snap = await getDoc(postRef);

      const newLikes = (snap.data().likes || 0) + 1;

      await updateDoc(postRef, { likes: newLikes });

      document.getElementById(`like-${postId}`).textContent = `${newLikes} Beğeni`;
    }
  } catch (err) {
    console.error("Tıklama işlemlerinde hata:", err);
    alert("İşlem sırasında bir hata oluştu: " + err.message);
  }
});


/* ============================
   11) SAYFA YÜKLENİNCE
============================ */
window.addEventListener("load", () => {
  // İlk yazı yorumlarını localStorage'dan yükle
  comments.forEach((c) => {
    const li = document.createElement("li");
    li.textContent = c;
    commentList.appendChild(li);
  });

  // Varsayılan kategori: ilk buton
  const firstBtn = document.querySelector(".category-btn");
  if (firstBtn) {
    firstBtn.classList.add("active");
    currentCategory = firstBtn.dataset.category;
    loadPostsFromFirestore();
  }
});

const imgModal = document.getElementById("imgModal");
const imgModalImg = document.getElementById("imgModalImg");
const imgModalClose = document.getElementById("imgModalClose");

// Görsele tıklayınca büyüt
document.addEventListener("click", (e) => {
  if (e.target.tagName === "IMG" && e.target.closest(".category-post")) {
    imgModalImg.src = e.target.src;
    imgModal.style.display = "flex";
  }
});

// Kapat
imgModalClose.addEventListener("click", () => {
  imgModal.style.display = "none";
  imgModalImg.src = "";
});

// Dışarı tıklayınca kapat
imgModal.addEventListener("click", (e) => {
  if (e.target === imgModal) {
    imgModal.style.display = "none";
    imgModalImg.src = "";
  }
});

const contactBtn = document.getElementById("contactBtn");
const contactInfo = document.getElementById("contactInfo");

contactBtn.addEventListener("click", () => {
  const name = document.getElementById("contactName").value.trim();
  const email = document.getElementById("contactEmail").value.trim();
  const msg = document.getElementById("contactMessage").value.trim();

  if (!name || !email || !msg) {
    contactInfo.textContent = "⚠️ Lütfen tüm alanları doldurun.";
    contactInfo.style.color = "red";
    return;
  }

  contactInfo.textContent = "✅ Mesajınız gönderildi!";
  contactInfo.style.color = "green";

  document.getElementById("contactName").value = "";
  document.getElementById("contactEmail").value = "";
  document.getElementById("contactMessage").value = "";
});
