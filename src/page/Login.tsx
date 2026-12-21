import { useState } from "react";
import { useNavigate } from "react-router";
import axios from "axios";
import "./Login.css";

export default function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState(false);

    const login = () => {
        axios.post("http://localhost:8881/login",
            { username: email, password: password }, { withCredentials: true })
            .then(response => {
                sessionStorage.setItem("__au__", response.headers.authorization);
                navigate("/", { replace: true }); // 페이지 이동 함수 (라우터 라이브러리 제공)
            }).catch(error => {
                setError(true);
                console.log(error);
            }).finally(() => {
                setEmail("");
                setPassword("");
            });
    };

    return (
        <div className="auth-wrapper">
            <div className="card auth-card p-4 p-md-5">

                <div className="text-center mb-4">
                    <h2 className="auth-logo mb-2">로그인</h2>
                    <p className="auth-subtitle mb-0">폐기 기반 식재료 재고관리 시스템</p>
                </div>

                <div className="mb-3">
                    <label htmlFor="email" className="form-label fw-semibold">이메일</label>
                    <input type="text" className="form-control" id="email"
                           placeholder="이메일을 입력하세요" required autoFocus
                           value={email} onChange={e => setEmail(e.target.value)} />
                </div>

                <div className="mb-4">
                    <label htmlFor="password" className="form-label fw-semibold">비밀번호</label>
                    <input type="password" className="form-control" id="password"
                           placeholder="비밀번호를 입력하세요" required
                           value={password} onChange={e => setPassword(e.target.value)} />
                </div>

                {error && (
                    <div className="alert alert-danger py-2 small">
                        아이디 또는 비밀번호가 올바르지 않습니다.
                    </div>
                )}

                <button type="button" className="btn btn-auth w-100" onClick={login}>로그인</button>
            </div>
        </div>
    );
}
