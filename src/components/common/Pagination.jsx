import { ChevronLeft, ChevronRight } from 'lucide-react';

const PAGE_GROUP = 5;

// 화면에 표시하는 페이지 번호는 1부터 시작한다.
function Pagination({ page, totalPages, onChange }) {
    const start = Math.floor((page - 1) / PAGE_GROUP) * PAGE_GROUP + 1;
    const end = Math.min(start + PAGE_GROUP - 1, totalPages);
    const numbers = Array.from({ length: end - start + 1 }, (_, index) => start + index);

    return (
        <nav aria-label="페이지" className="mt-12 flex items-center justify-center gap-1">
            <button
                type="button"
                onClick={() => onChange(page - 1)}
                disabled={page === 1}
                className="flex items-center px-3 py-2 text-sm text-gray-700 disabled:cursor-default disabled:text-gray-300"
            >
                <ChevronLeft size={16} />
                이전
            </button>
            {numbers.map((number) => (
                <button
                    key={number}
                    type="button"
                    onClick={() => onChange(number)}
                    aria-current={number === page ? 'page' : undefined}
                    className={
                        number === page
                            ? 'h-9 w-9 rounded-lg bg-brand text-sm font-semibold text-white'
                            : 'h-9 w-9 rounded-lg text-sm text-gray-700 hover:bg-brand-light'
                    }
                >
                    {number}
                </button>
            ))}
            <button
                type="button"
                onClick={() => onChange(page + 1)}
                disabled={page >= totalPages}
                className="flex items-center px-3 py-2 text-sm text-gray-700 disabled:cursor-default disabled:text-gray-300"
            >
                다음
                <ChevronRight size={16} />
            </button>
        </nav>
    );
}

export default Pagination;
