// MySQL 데이터베이스와 연결하기 위한 모듈
import mysql from "mysql2/promise";
// 환경변수(.env)를 불러오기 위한 모듈
import dotenv from "dotenv";
// .env 파일의 환경변수를 읽어옴
dotenv.config();

// =========================================
// MySQL 연결 설정
// =========================================

// ★ 데이터베이스 연결 풀 생성
const pool = mysql.createPool({
    // 데이터베이스 서버 주소
    host: process.env.DB_HOST,

    // 데이터베이스 사용자 이름
    user: process.env.DB_USER,

    // 데이터베이스 비밀번호
    password: process.env.DB_PASSWORD,

    // 사용할 데이터베이스 이름
    database: process.env.DB_NAME,

    // 데이터베이스 포트 번호
    // 환경변수에 PORT가 없으면 기본값 3306 사용
    port: Number(process.env.DB_PORT || 3306),

    // 연결 요청이 들어왔을 때 대기할 수 있도록 설정
    waitForConnections: true,

    // 동시에 생성할 수 있는 최대 연결 수
    connectionLimit: 10,

    // 대기 중인 연결 요청 수 제한
    // 0은 제한 없이 대기 요청을 받을 수 있다는 의미
    queueLimit: 0
});
// 다른 파일에서도 데이터베이스 연결 풀을 사용할 수 있도록 내보냄
export default pool;