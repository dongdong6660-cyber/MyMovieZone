// ==============================================================
// TÀI LIỆU KHỞI TẠO DỮ LIỆU MẪU LÊN FIRESTORE
// - Đọc danh sách (getDocs): https://firebase.google.com/docs/firestore/query-data/get-data#get_all_documents_in_a_collection
// - Thêm dữ liệu (addDoc):   https://firebase.google.com/docs/firestore/manage-data/add-data#add_a_document
// ==============================================================

import { db } from "./firebase_config.js";
import { 
  collection, 
  addDoc, 
  getDocs 
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

// 1. Mảng dữ liệu mẫu
export const sampleProducts = [
  {
    Image: "https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
    Name: "Inception",
    Runtime: "148 minutes",
    information: "Dom Cobb là một chuyên gia đánh cắp bí mật từ tiềm thức trong giấc mơ. Nhiệm vụ lần này của anh là gieo một ý tưởng vào tâm trí mục tiêu.",
    release: "July 16, 2010"
  },
  {
    Image: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    Name: "Interstellar",
    Runtime: "169 minutes",
    information: "Một nhóm phi hành gia du hành qua lỗ sâu để tìm kiếm hành tinh có thể trở thành mái nhà mới cho nhân loại.",
    release: "November 7, 2014"
  },
  {
    Image: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    Name: "The Dark Knight",
    Runtime: "152 minutes",
    information: "Batman đối đầu với Joker, kẻ gieo rắc hỗn loạn và thử thách giới hạn đạo đức của thành phố Gotham.",
    release: "July 18, 2008"
  },
  {
    Image: "https://image.tmdb.org/t/p/w500/kyeqWdyUXW608qlYkRqosgbbJyK.jpg",
    Name: "Avatar",
    Runtime: "162 minutes",
    information: "Trên hành tinh Pandora, Jake Sully đứng giữa nhiệm vụ của con người và mối liên kết ngày càng sâu sắc với người Na'vi.",
    release: "December 18, 2009"
  },
  {
    Image: "https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg",
    Name: "The Matrix",
    Runtime: "136 minutes",
    information: "Neo khám phá ra thực tại mà anh biết chỉ là một mô phỏng và tham gia cuộc chiến giành tự do cho nhân loại.",
    release: "March 31, 1999"
  }
];

// 2. Tự động kiểm tra và nạp dữ liệu mẫu lên Firebase nếu collection "products" đang trống
export async function initDefaultData() {
// Trỏ tới collection "products" trên Firestore
  const productsRef = collection(db, "products");

  // Lấy toàn bộ document hiện có để kiểm tra xem database có trống không
  const snapshot = await getDocs(productsRef);

  if (snapshot.empty) {
    console.log("Firestore đang trống -> Tự động nạp dữ liệu mẫu lên Firebase...");
    for (const item of sampleProducts) {
      // Dùng addDoc() để Firebase tự sinh ID ngẫu nhiên cho từng món
      await addDoc(productsRef, {
        ...item,
        createdAt: new Date()
      });
    }
    console.log("Đã nạp xong 5 phim mẫu lên Firebase!");
    return true;
  }

  return false;
}
