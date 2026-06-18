// =====================================================================
// DỰ ÁN: BACKEND API SERVER & SQLITE DATABASE ENGINE TÍCH HỢP
// =====================================================================

// Nạp các thư viện cần thiết vào project
const express = require('express'); // Thư viện tạo Web Server/API
const cors = require('cors');       // Cơ chế bảo mật, cho phép ứng dụng Frontend ở máy khác gọi được API này
const sqlite3 = require('sqlite3').verbose(); // Thư viện cơ sở dữ liệu SQLite, .verbose() để hiện log chi tiết khi lỗi
const app = express();

// Cấu hình Middleware cho Express Server
app.use(express.json()); // Bắt buộc phải có để server hiểu được dữ liệu dạng JSON do Frontend gửi lên
app.use(cors());         // Bật tính năng CORS cho phép giao tiếp xuyên nền tảng

// 1. Khởi tạo Database SQLite chạy trực tiếp trong bộ nhớ RAM (Xóa đi khi tắt server, ưu điểm: Tốc độ siêu nhanh)
const db = new sqlite3.Database(':memory:');

// Khởi chạy câu lệnh SQL để tạo cấu trúc bảng 'history' chứa lịch sử tra cứu
db.run(`CREATE TABLE history (
    id INTEGER PRIMARY KEY AUTOINCREMENT, -- Khóa chính, tự động tăng từ 1, 2, 3...
    city TEXT NOT NULL,                  -- Tên thành phố (Chuỗi chữ)
    temp REAL NOT NULL,                  -- Nhiệt độ thực tế (Số thực float)
    description TEXT NOT NULL,           -- Trạng thái thời tiết (mưa, nắng, nhiều mây...)
    time TEXT NOT NULL                   -- Thời gian lúc tra cứu
)`, (err) => {
    // Hàm callback (hàm chạy sau khi lệnh SQL thực thi xong) để kiểm tra xem có lỗi gì không
    if (err) {
        // \x1b[31m là mã màu ANSI để in chữ ra terminal có màu ĐỎ
        console.error("\x1b[31m[LỖI]\x1b[0m Không thể khởi tạo cơ sở dữ liệu:", err.message);
    } else {
        // \x1b[32m là mã màu ANSI để in chữ màu XANH LÁ CÂY
        console.log("\x1b[32m[OK]\x1b[0m Hệ thống SQLite RAM đã khởi tạo thành công bảng 'history'.");
    }
});

// Kho dữ liệu khí tượng cục bộ dự phòng (Dùng làm phương án cứu cánh nếu mất mạng không gọi được API ngoài)
const LOCAL_WEATHER_FALLBACK = {
    "hanoi": { city: "Hà Nội", temp: 29.5, description: "Nhiều mây, độ ẩm cao", icon: "🌧️" },
    "tokyo": { city: "Tokyo", temp: 18.2, description: "Trời se lạnh, trong xanh", icon: "☀️" },
    "paris": { city: "Paris", temp: 21.0, description: "Có mây rải rác, mát mẻ", icon: "⛅" },
    "saigon": { city: "TP. Hồ Chí Minh", temp: 34.2, description: "Nắng nóng diện rộng", icon: "☀️" },
    "london": { city: "London", temp: 14.5, description: "Nhiều sương mù, mưa nhỏ", icon: "🌧️" }
};

// Khóa token API lấy từ trang OpenWeatherMap để kết nối lấy dữ liệu thời tiết thật trên toàn thế giới
const API_KEY = "64c9a8dbf1a2ccaf6cd28e75e119bc16"; 

// =====================================================================
// API 1: TRUY XUẤT THỜI TIẾT HIỆN TẠI & DỰ BÁO XU THẾ KÈM FALLBACK AUTOMATION
// (Frontend sẽ gửi yêu cầu bằng phương thức POST lên địa điểm này)
// =====================================================================
app.post('/api/weather', async (req, res) => {
    // Bóc tách biến 'city' từ trong body (dữ liệu gói tin) do Frontend gửi lên
    const { city } = req.body;
    
    // Nếu Frontend không gửi tên thành phố lên thì trả về mã lỗi 400 (Bad Request) ngay lập tức
    if (!city) {
        return res.status(400).json({ error: "Tham số truy vấn thành phố không hợp lệ!" });
    }

    // Làm sạch chuỗi chữ: chuyển chữ thường, xóa khoảng trắng rìa, xóa khoảng trắng giữa bằng Regex để làm key tìm kiếm
    const cityCleanKey = city.toLowerCase().trim().replace(/\s/g, '');
    
    // Tạo 2 đường link URL để tí nữa gọi sang server OpenWeatherMap (1 cái lấy thời tiết hiện tại, 1 cái lấy dự báo tương lai)
    const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric&lang=vi`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=metric&lang=vi`;

    try {
        console.log(`\n\x1b[36m[REST-API]\x1b[0m Đang kết nối máy chủ OpenWeatherMap cho địa điểm: ${city}...`);
        
        // Dùng hàm fetch() gọi dữ liệu từ link URL thời tiết hiện tại (hàm async/await giúp đợi tải xong mới chạy dòng dưới)
        const currentRes = await fetch(currentUrl);
        const currentData = await currentRes.json(); // Chuyển đổi dữ liệu thô nhận được sang dạng object JSON

        // Mã code 200 tức là server OpenWeatherMap tìm thấy thành phố hợp lệ và trả về thành công
        if (currentData.cod === 200) {
            // Tiếp tục fetch đường link dự báo thời tiết mấy ngày tới
            const forecastRes = await fetch(forecastUrl);
            const forecastData = await forecastRes.json();

            // OpenWeatherMap trả về mảng 40 mốc (cứ 3 tiếng 1 mốc). 
            // Ta lấy mốc số 8 (8 * 3 = 24 tiếng sau -> Ngày mai), mốc 16 (Ngày kia), mốc 24 (3 ngày tới)
            const forecastList = [
                { date: "Mốc t+1 (Ngày mai)", temp: Math.round(forecastData.list[8].main.temp), desc: forecastData.list[8].weather[0].description },
                { date: "Mốc t+2 (Ngày kia)", temp: Math.round(forecastData.list[16].main.temp), desc: forecastData.list[16].weather[0].description },
                { date: "Mốc t+3 (3 ngày tới)", temp: Math.round(forecastData.list[24].main.temp), desc: forecastData.list[24].weather[0].description }
            ];

            // Gộp tất cả thông tin gọn gàng vào 1 object duy nhất
            const weatherInfo = {
                city: currentData.name,
                temp: currentData.main.temp,
                description: currentData.weather[0].description,
                forecast: forecastList
            };

            // Gọi hàm phụ ghi bản ghi thời tiết này vào SQLite database để lưu lịch sử
            saveHistoryToDatabase(weatherInfo);
            
            // Bắn dữ liệu về cho Frontend hiển thị lên màn hình công khai
            return res.json(weatherInfo);
        }

        // Nếu OpenWeatherMap trả về lỗi (ví dụ sai API key hoặc quá lượt dùng), tự động kích hoạt nhảy xuống khối catch
        throw new Error("API Key giới hạn tần suất hoặc mất kết nối mạng.");

    } catch (error) {
        // KHỐI DỰ PHÒNG (FALLBACK): Chạy khi mất mạng hoặc API ngoài bị lỗi
        console.log(`\x1b[33m[AUTOMATIC-FALLBACK]\x1b[0m Không thể tải dữ liệu ngoài tuyến. Kích hoạt thuật toán mô phỏng nội bộ cho: ${city}`);
        
        // Tìm kiếm xem thành phố nhập vào có nằm trong kho lưu trữ mẫu cứng ở trên không
        let baseData = LOCAL_WEATHER_FALLBACK[cityCleanKey];
        
        // Nếu Frontend nhập một thành phố lạ hoắc không có trong kho mẫu -> Tự dùng hàm Math.random() chế đại nhiệt độ ngẫu nhiên từ 18 đến 32 độ
        if (!baseData) {
            const mockTemp = parseFloat((Math.random() * 14 + 18).toFixed(1));
            baseData = {
                city: city.charAt(0).toUpperCase() + city.slice(1), // Viết hoa chữ cái đầu tiên của tên thành phố cho đẹp
                temp: mockTemp,
                description: "Khí áp ổn định, mây thay đổi (Hệ thống giả lập)"
            };
        }

        // Tự tạo mảng dữ liệu dự báo giả lập bằng cách cộng trừ toán học cơ bản dựa vào nhiệt độ gốc vừa chế
        const forecastList = [
            { date: "Mốc t+1 (Ngày mai)", temp: Math.round(baseData.temp + 1), desc: "Dự báo mây nhẹ" },
            { date: "Mốc t+2 (Ngày kia)", temp: Math.round(baseData.temp - 1.5), desc: "Khả năng có mưa" },
            { date: "Mốc t+3 (3 ngày tới)", temp: Math.round(baseData.temp), desc: "Thời tiết quang đãng" }
        ];

        const weatherInfo = {
            city: baseData.city,
            temp: baseData.temp,
            description: baseData.description,
            forecast: forecastList
        };

        // Dữ liệu giả lập nhưng vẫn được lưu vào SQLite Database như dữ liệu thật để Frontend tra cứu đồng bộ
        saveHistoryToDatabase(weatherInfo);
        
        // Trả kết quả giả lập về cho Frontend dùng tạm
        return res.json(weatherInfo);
    }
});

// Hàm bổ trợ thực hiện lệnh INSERT ghi dữ liệu vào bảng cơ sở dữ liệu SQLite
function saveHistoryToDatabase(info) {
    const currentTime = new Date().toLocaleTimeString(); // Lấy khung giờ hiện tại của hệ thống máy tính dạng Giờ:Phút:Giây
    
    // Câu lệnh SQL mẫu chuẩn dùng dấu chấm hỏi (?) để chống lỗi bảo mật SQL Injection khét tiếng
    db.run("INSERT INTO history (city, temp, description, time) VALUES (?, ?, ?, ?)", 
        [info.city, info.temp, info.description, currentTime], function(err) {
            if (err) {
                console.error("\x1b[31m[SQL-ERROR]\x1b[0m Lỗi lưu trữ lịch sử SQL:", err.message);
            } else {
                // this.lastID là tính năng của SQLite trả về số thứ tự ID tự động tăng vừa được chèn vào bảng
                console.log(`\x1b[32m[SQL-INSERT]\x1b[0m Đã đồng bộ bản ghi ID: ${this.lastID} | ${info.city} | ${info.temp}°C vào DB.`);
            }
        });
}

// =====================================================================
// API 2: TRUY VẤN NHẬT KÝ SQLITE CÓ BỘ LỌC ĐIỀU KIỆN
// (Frontend gửi yêu cầu GET kèm theo tham số ?filter= trên thanh URL)
// =====================================================================
app.get('/api/history', (req, res) => {
    const { filter } = req.query; // Đọc tham số filter từ chuỗi URL Query
    let query = "SELECT * FROM history ORDER BY id DESC"; // Lệnh mặc định: Lấy toàn bộ mảng, cái nào mới nhất xếp lên đầu (DESC)

    // Nếu filter truyền lên bằng chữ 'cool' -> Thay đổi câu lệnh SQL để lọc các dòng có cột temp < 25
    if (filter === 'cool') {
        query = "SELECT * FROM history WHERE temp < 25 ORDER BY id DESC";
    // Nếu filter bằng 'hot' -> Thay đổi câu lệnh SQL lọc lấy các dòng có cột temp >= 25
    } else if (filter === 'hot') {
        query = "SELECT * FROM history WHERE temp >= 25 ORDER BY id DESC";
    }

    // Thực thi câu truy vấn lấy mảng dữ liệu (dùng hàm db.all để quét lấy tất cả dòng thỏa mãn)
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error("\x1b[31m[SQL-ERROR]\x1b[0m Thất bại khi thực thi truy vấn SELECT:", err.message);
            return res.status(500).json({ error: "Lỗi cơ sở dữ liệu hệ thống!" });
        }
        // Trả mảng kết quả 'rows' thu được về cho Frontend dạng mảng JSON (Nếu rỗng thì trả về mảng rỗng [])
        res.json(rows || []);
    });
});

// KHỞI CHẠY EXPRESS SERVER LẮNG NGHE ĐƯỜNG TRUYỀN CỔNG 3000
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`\n====================================================================`);
    console.log(`🚀 \x1b[32mKHỞI CHẠY THÀNH CÔNG EXPRESS WEB SERVER TẠI CỔNG TRUY CẬP: ${PORT}\x1b[0m`);
    console.log(`👉 API EndPoint: http://localhost:${PORT}/api/weather`);
    console.log(`👉 Database Client: http://localhost:${PORT}/api/history?filter=all`);
    console.log(`====================================================================\n`);
});