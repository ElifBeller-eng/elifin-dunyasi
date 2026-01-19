/* ============================
   0) FIREBASE IMPORTS
============================ */
import { db } from "./firebase.js";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  deleteDoc,
  getDoc,
  updateDoc,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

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
   1) İLK YAZI (LocalStorage - Demo)
============================ */
let comments = JSON.parse(localStorage.getItem("comments")) || [];
const likeBtn = document.getElementById("likeBtn");
const likeCountSpan = document.getElementById("likeCount");

let likeCount = Number(localStorage.getItem("likeCount")) || 0;
if(likeCountSpan) likeCountSpan.textContent = `${likeCount} Beğeni`;

if(likeBtn) {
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
}

/* ============================
   2) İLK YAZI – YORUM
============================ */
const commentInput = document.getElementById("commentInput");
const commentBtn = document.getElementById("commentBtn");
const commentList = document.getElementById("commentList");
const visitorNameInput = document.getElementById("visitorName"); // İsim kutusu
const username = document.getElementById("username"); // Admin kutusu

if(commentBtn) {
  commentBtn.addEventListener("click", () => {
    const commentText = commentInput.value.trim();
    if (commentText === "") return alert("Yorum boş olamaz!");

    // İsim Belirleme
    let finalName = visitorNameInput.value.trim();
    if (!finalName) {
        // Eğer ziyaretçi adı yoksa ve Admin giriş yapmışsa "Elif" yaz
        finalName = (username.value === "Elif") ? "Elif (Yönetici)" : "Anonim";
    }

    const fullComment = `${finalName}: ${commentText}`;
    
    const li = document.createElement("li");
    li.textContent = fullComment;
    commentList.appendChild(li);
    comments.push(fullComment);
    localStorage.setItem("comments", JSON.stringify(comments));
    
    commentInput.value = "";
    visitorNameInput.value = "";
  });
}

/* ============================
   3) ADMIN LOGIN
============================ */
const loginBtn = document.getElementById("loginBtn");
const password = document.getElementById("password");
const loginMessage = document.getElementById("loginMessage");

if(loginBtn) {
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
}

/* ============================
   4) TEMA
============================ */
const themeToggle = document.getElementById("themeToggle");
if(themeToggle) {
  themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    themeToggle.textContent =
      document.body.classList.contains("dark-mode") ? "☀️ Açık Tema" : "🌙 Karanlık Tema";
  });
}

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
    loadPostsFromFirestore();
  });
});

/* ============================
   6) GÖRSEL ÖNİZLEME (Dosya Seçilince)
============================ */
const imageInput = document.getElementById("imageInput");
const previewImage = document.getElementById("previewImage");

if(imageInput) {
  imageInput.addEventListener("change", function() {
    const file = this.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(e) {
        previewImage.src = e.target.result;
        previewImage.style.display = "block";
      }
      reader.readAsDataURL(file);
    } else {
      previewImage.style.display = "none";
      previewImage.src = "";
    }
  });
}

/* ============================
   7) GÖNDERİ EKLEME (CLOUDINARY + FIRESTORE)
============================ */
const addPostBtn = document.getElementById("addPostBtn");
const newPostInput = document.getElementById("newPostInput");
const newPostDescription = document.getElementById("newPostDescription");
const categorySelect = document.getElementById("categorySelect");

// --- CLOUDINARY AYARLARI ---
const CLOUD_NAME = "dz6ltrrr4";  // Senin Cloud ismin
const UPLOAD_PRESET = "elif_blog"; // Senin Preset ismin

if(addPostBtn) {
  addPostBtn.addEventListener("click", async () => {
    const title = newPostInput.value.trim();
    const text = newPostDescription.value.trim();
    const category = categorySelect.value;
    const file = imageInput.files[0];

    if (title === "" || text === "") {
      return alert("Başlık ve açıklama boş olamaz!");
    }

    addPostBtn.textContent = "Resim Yükleniyor...";
    addPostBtn.disabled = true;

    let uploadedImageUrl = "";

    try {
      // 1. Resmi Cloudinary'ye Yükle
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", UPLOAD_PRESET);

        // Fetch ile Cloudinary API'ye istek atıyoruz
        const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
          method: "POST",
          body: formData
        });

        const data = await response.json();
        
        if(data.secure_url) {
          uploadedImageUrl = data.secure_url;
          console.log("Resim başarıyla yüklendi:", uploadedImageUrl);
        } else {
          throw new Error("Resim yükleme hatası: " + (data.error?.message || "Bilinmeyen hata"));
        }
      }

      // 2. Verileri Firestore'a Kaydet
      await addDoc(collection(db, "posts"), {
        title,
        text,
        category,
        imageUrl: uploadedImageUrl, // Cloudinary linki buraya
        likes: 0,
        createdAt: new Date()
      });

      alert("Gönderi Başarıyla Eklendi! 🌸");

      // Formu temizle
      newPostInput.value = "";
      newPostDescription.value = "";
      imageInput.value = "";
      previewImage.style.display = "none";
      previewImage.src = "";

      // Eğer şu an o kategorideysen sayfayı yenile
      if (currentCategory === category) {
        loadPostsFromFirestore();
      }

    } catch (err) {
      console.error("Hata:", err);
      alert("Bir hata oluştu: " + err.message);
    } finally {
      addPostBtn.textContent = "Yazıyı Ekle";
      addPostBtn.disabled = false;
    }
  });
}

/* ============================
   8) GÖNDERİLERİ LİSTELEME
============================ */
async function loadPostsFromFirestore() {
  if (!currentCategory) return;

  try {
    const q = query(
      collection(db, "posts"),
      where("category", "==", currentCategory),
      orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      categoryPosts.innerHTML = `<h3>${categoryTitles[currentCategory]}</h3><p>Bu kategoride henüz paylaşım yok.</p>`;
      return;
    }

    let html = `<h3>${categoryTitles[currentCategory]}</h3>`;

    snapshot.forEach((docSnap) => {
      const p = docSnap.data();
      const id = docSnap.id;

      html += `
        <div class="category-post" data-id="${id}">
          ${
            p.imageUrl
              ? `<img src="${p.imageUrl}" class="post-thumb" alt="Görsel" style="height: 250px; width: auto; max-width: 100%; object-fit: cover; display: block; margin: 0 auto 10px auto; border-radius:8px; cursor:pointer;">`
              : ""
          }
          <h4>${p.title}</h4>
          <p>${p.text}</p>

          <button class="like-btn" data-id="${id}">❤️ Beğen</button>
          <span class="like-count" id="like-${id}">${p.likes || 0} Beğeni</span>

          <div class="comments">
            <ul id="comments-${id}"></ul>
            
            <input type="text" id="commentName-${id}" placeholder="Adınız" style="width: 100%; margin-bottom: 5px; padding: 5px; border: 1px solid #ccc; border-radius: 5px;">
            
            <textarea class="comment-input" id="commentInput-${id}" placeholder="Yorum yaz..." style="margin-top:0;"></textarea>
            <button class="add-comment-btn" data-id="${id}">Yorumu Gönder</button>
          </div>
        </div>
      `;
    });

    categoryPosts.innerHTML = html;
    snapshot.forEach((docSnap) => loadComments(docSnap.id));

  } catch (err) {
    console.error("Gönderiler yüklenirken hata:", err);
    categoryPosts.innerHTML = "<p>Veriler çekilirken bir hata oluştu.</p>";
  }
}

/* ============================
   9) YORUMLARI YÜKLEME
============================ */
async function loadComments(postId) {
  try {
    const commentsRef = collection(db, "posts", postId, "comments");
    // Yorumları tarihe göre sıralayabilirsin (opsiyonel)
    // const q = query(commentsRef, orderBy("createdAt", "asc"));
    // const snapshot = await getDocs(q);
    const snapshot = await getDocs(commentsRef);

    const list = document.getElementById(`comments-${postId}`);
    if (!list) return;
    list.innerHTML = "";

    snapshot.forEach((c) => {
      const data = c.data();
      list.innerHTML += `
        <li>
          <strong>${data.username}:</strong> ${data.comment}
          <button class="delete-comment" data-post="${postId}" data-id="${c.id}" style="border:none; background:none; cursor:pointer;">❌</button>
        </li>
      `;
    });
  } catch (err) {
    console.error("Yorumlar yüklenirken hata:", err);
  }
}

/* ============================
   10) TIKLAMA İŞLEMLERİ (Yorum, Beğeni, Modal)
============================ */
const imgModal = document.getElementById("imgModal");
const imgModalImg = document.getElementById("imgModalImg");
const imgModalClose = document.getElementById("imgModalClose");

document.addEventListener("click", async (e) => {
  try {
    // GÖRSEL BÜYÜT (MODAL)
    if (e.target.tagName === "IMG" && e.target.closest(".category-post")) {
      imgModalImg.src = e.target.src;
      imgModal.style.display = "flex";
      return;
    }

    // YORUM EKLE (GÜNCELLENDİ: İSİM ALMA)
    if (e.target.classList.contains("add-comment-btn")) {
      const postId = e.target.dataset.id;
      const input = document.getElementById(`commentInput-${postId}`);
      const nameInput = document.getElementById(`commentName-${postId}`); // İsim kutusu

      const commentText = input.value.trim();
      let visitorName = nameInput.value.trim();

      if (!commentText) return alert("Yorum boş olamaz!");

      // İsim boşsa Anonim yap
      if(!visitorName) {
          visitorName = "Anonim";
      }

      await addDoc(collection(db, "posts", postId, "comments"), {
        username: visitorName, // Kullanıcının girdiği isim
        comment: commentText,
        createdAt: new Date()
      });

      input.value = "";
      nameInput.value = ""; // Kutuyu temizle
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
    console.error("İşlem hatası:", err);
    alert("İşlem sırasında bir hata oluştu: " + err.message);
  }
});

// MODAL KAPAT
if(imgModalClose) {
  imgModalClose.addEventListener("click", () => {
    imgModal.style.display = "none";
    imgModalImg.src = "";
  });
}
if(imgModal) {
  imgModal.addEventListener("click", (e) => {
    if (e.target === imgModal) {
      imgModal.style.display = "none";
      imgModalImg.src = "";
    }
  });
}

/* ============================
   11) İLETİŞİM (FIRESTORE)
============================ */
const contactBtn = document.getElementById("contactBtn");
const contactInfo = document.getElementById("contactInfo");

if(contactBtn) {
  contactBtn.addEventListener("click", async () => {
    const name = document.getElementById("contactName").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const msg = document.getElementById("contactMessage").value.trim();

    if (!name || !email || !msg) {
      contactInfo.textContent = "⚠️ Lütfen tüm alanları doldurun.";
      contactInfo.style.color = "red";
      return;
    }

    contactBtn.textContent = "Gönderiliyor...";
    contactBtn.disabled = true;

    try {
      // Mesajı veritabanına kaydet
      await addDoc(collection(db, "messages"), {
        senderName: name,
        senderEmail: email,
        message: msg,
        sentAt: new Date()
      });

      contactInfo.textContent = "✅ Mesajınız veritabanına kaydedildi! Teşekkürler.";
      contactInfo.style.color = "green";

      // Kutuları temizle
      document.getElementById("contactName").value = "";
      document.getElementById("contactEmail").value = "";
      document.getElementById("contactMessage").value = "";

    } catch (err) {
      console.error("Mesaj gönderme hatası:", err);
      contactInfo.textContent = "❌ Bir hata oluştu, mesajınız gidemedi.";
      contactInfo.style.color = "red";
    } finally {
      contactBtn.textContent = "Mesaj Gönder";
      contactBtn.disabled = false;
    }
  });
}

/* ============================
   12) SAYFA YÜKLENİNCE
============================ */
window.addEventListener("load", () => {
  // İlk yazı yorumları
  comments.forEach((c) => {
    const li = document.createElement("li");
    li.textContent = c;
    if(commentList) commentList.appendChild(li);
  });

  // Varsayılan kategori
  const firstBtn = document.querySelector(".category-btn");
  if (firstBtn) {
    firstBtn.classList.add("active");
    currentCategory = firstBtn.dataset.category;
    loadPostsFromFirestore();
  }
});