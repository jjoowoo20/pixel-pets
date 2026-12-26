// MySQL 데이터베이스와 연결하기 위한 모듈
import mysql from "mysql2/promise";
// 환경변수(.env)를 불러오기 위한 모듈
import dotenv from "dotenv";
// .env 파일의 환경변수를 읽어옴
dotenv.config();


// MySQL 접속 정보 (init.js에서 데이터베이스를 만들 때도 사용)
export const connectionOptions = {
    // 데이터베이스 서버 주소
    host: process.env.DB_HOST,

    // 데이터베이스 사용자 이름
    user: process.env.DB_USER,

    // 데이터베이스 비밀번호
    password: process.env.DB_PASSWORD,

    // 데이터베이스 포트 번호
    // 환경변수에 DB_PORT가 없으면 기본값 3306 사용
    port: Number(process.env.DB_PORT || 3306),

    // 온라인 DB는 암호화 연결(TLS)이 필요하므로 DB_SSL=true로 설정
    ssl: process.env.DB_SSL === "true"
        ? { minVersion: "TLSv1.2" }
        : undefined
};

// 서버가 외국에 있어도 출석과 퀘스트가 한국 시간 자정에 초기화되도록 고정
const TIME_ZONE = "+09:00";

//  데이터베이스 연결 풀 생성
const pool = mysql.createPool({
    ...connectionOptions,

    // 사용할 데이터베이스 이름
    database: process.env.DB_NAME,

    // 날짜를 읽을 때 사용할 시간대
    timezone: TIME_ZONE,

    // 연결 요청이 들어왔을 때 대기할 수 있도록 설정
    waitForConnections: true,

    // 동시에 생성할 수 있는 최대 연결 수
    connectionLimit: 10,

    // 대기 중인 연결 요청 수 제한
    // 0은 제한 없이 대기 요청을 받을 수 있다는 의미
    queueLimit: 0
});

// 새 연결마다 시간대를 맞추고, 잠금을 기다린 뒤에는 항상 최신 값을 읽게 설정
pool.on("connection", connection => {
    connection.query(
        `SET time_zone = '${TIME_ZONE}',
             transaction_isolation = 'READ-COMMITTED'`,
        error => {
            if (!error) return;

            console.error("DB 연결 설정 오류:", error.message);
            connection.destroy();
        }
    );
});

// 다른 파일에서도 데이터베이스 연결 풀을 사용할 수 있도록 내보냄
export default pool;
