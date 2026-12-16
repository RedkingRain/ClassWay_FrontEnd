import { Component } from 'react';

// React는 화면 그리기 중 오류를 잡는 기능을 클래스 컴포넌트로만 제공함
export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
                    <p className="text-lg font-semibold">화면을 불러오는 중 문제가 발생하였습니다.</p>
                    <p className="text-s text-gray-500">잠시 후 다시 시도해 주세요.</p>
                    {/* 라우터 밖에 있어서 useNavigate 대신 페이지를 새로 불러옴 */}
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="h-12 rounded-lg bg-brand px-6 text-sm font-medium text-white transition hover:bg-brand/90"
                    >
                        새로고침
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}