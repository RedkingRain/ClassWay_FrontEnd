// 색, 로고, 문구는 카카오, 네이버, 구글 로그인 공식 디자인 가이드 그대로
const buttonClass =
    'flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[15px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50';

function SocialLoginButtons({ onSelect, disabled }) {
    return (
        <div className="space-y-2.5">
            <button
                type="button"
                onClick={() => onSelect('kakao')}
                disabled={disabled}
                className={`${buttonClass} bg-[#FEE500] text-black/85 hover:brightness-95`}
            >
                <svg className="h-[18px] w-[18px]" viewBox="173.5 16.5 13 13" aria-hidden="true">
                    <path
                        fill="#000000"
                        d="M180.001 16.5225C176.422 16.5225 173.522 19.0037 173.522 22.0641C173.522 24.0312 174.722 25.7596 176.529 26.7423L175.918 29.2113C175.895 29.285 175.913 29.364 175.962 29.4184C175.998 29.457 176.046 29.478 176.093 29.478C176.134 29.478 176.174 29.464 176.208 29.4341L178.834 27.5144C179.212 27.5723 179.601 27.6039 179.999 27.6039C183.577 27.6039 186.478 25.1226 186.478 22.0623C186.478 19.002 183.578 16.5225 180.001 16.5225Z"
                    />
                </svg>
                카카오 로그인
            </button>

            <button
                type="button"
                onClick={() => onSelect('naver')}
                disabled={disabled}
                className={`${buttonClass} bg-[#03A94D] text-white hover:brightness-95`}
            >
                <svg className="h-3.5 w-3.5" viewBox="7.36 7.42 9.18 9.16" aria-hidden="true">
                    <path fill="#FFFFFF" d="M13.68 12.37L10.05 7.42H7.36v9.16h2.86v-4.95l3.63 4.95h2.69V7.42h-2.86v4.95z" />
                </svg>
                네이버 로그인
            </button>

            <button
                type="button"
                onClick={() => onSelect('google')}
                disabled={disabled}
                className={`${buttonClass} border border-[#747775] bg-white text-[#1F1F1F] hover:bg-[#EEEEEE]`}
            >
                {/* 구글 공식 버튼 코드의 G 로고 그대로 */}
                <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                Google 계정으로 로그인
            </button>
        </div>
    );
}

export default SocialLoginButtons;