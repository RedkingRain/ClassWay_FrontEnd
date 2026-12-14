import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

// 공용 드롭다운 (기본 select는 펼친 목록을 꾸밀 수 없어서 직접 그림)
// options: [{ value, label }], value: 고른 값 (안 골랐으면 ''), onChange(고른 value)
function Dropdown({ options, value, onChange, placeholder = '선택하세요', id, label, prefix, small = false,
                      disabled = false, className = '', searchable = false }) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const selected = options.find((option) => option.value === value);
    const filteredOptions = searchable
        ? options.filter((option) => option.label.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
        : options;
    const visibleOptions = searchable ? filteredOptions.slice(0, 100) : filteredOptions;

    function close() {
        setIsOpen(false);
        setSearch('');
    }

    function handleSelect(nextValue) {
        onChange(nextValue);
        close();
    }

    return (
        <div className={`relative ${className}`}>
            <button
                type="button"
                id={id}
                onClick={() => isOpen ? close() : setIsOpen(true)}
                disabled={disabled}
                aria-expanded={isOpen}
                aria-label={label && `${label}, 지금 ${selected ? selected.label : '선택 안 함'}`}
                className={`flex w-full items-center justify-between gap-6 rounded-lg border bg-white pl-4 pr-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-60 ${
                    small ? 'py-1.5' : 'py-2.5'
                } ${isOpen ? 'border-brand' : 'border-gray-300 hover:border-gray-400'} ${
                    selected ? 'text-gray-700' : 'text-gray-400'
                }`}
            >
                {prefix ? <span className="flex min-w-0 items-center gap-1 whitespace-nowrap">
                    <span className="mr-1 text-xs text-gray-400">{prefix}</span>
                    <span className="truncate" title={selected?.label}>{selected ? selected.label : placeholder}</span>
                    {selected?.count > 0 && <span className="font-semibold text-point">{selected.count}</span>}
                </span> : <span className="min-w-0 flex-1 truncate whitespace-nowrap" title={selected?.label}>{selected ? selected.label : placeholder}</span>}
                <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={`shrink-0 text-gray-500 transition ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>

            {isOpen && (
                <>
                    {/* 목록 바깥을 누르면 닫히게 화면 전체에 투명한 판을 깔아 둠 */}
                    <button
                        type="button"
                        aria-label="목록 닫기"
                        onClick={close}
                        className="fixed inset-0 z-10 cursor-default"
                    />
                    <div className={`absolute right-0 z-20 mt-2 w-full rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg ${searchable ? 'min-w-[240px]' : 'max-h-72 min-w-max overflow-y-auto'}`}>
                        {searchable && <input autoFocus type="search" value={search} onChange={(event) => setSearch(event.target.value)}
                            onKeyDown={(event) => { if (event.key === 'Escape') close(); }}
                            aria-label={`${label || '항목'} 검색`} placeholder="클래스 검색"
                            className="mb-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand" />}
                        <ul className={searchable ? 'max-h-64 overflow-y-auto' : ''}>
                            {visibleOptions.map((option) => {
                                const isSelected = option.value === value;
                                return (
                                    <li key={option.value}>
                                        <button
                                            type="button"
                                            onClick={() => handleSelect(option.value)}
                                            aria-current={isSelected ? 'true' : undefined}
                                            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${
                                                isSelected
                                                    ? 'bg-gray-100 font-semibold text-gray-900'
                                                    : 'text-gray-700 hover:bg-gray-50'
                                            }`}
                                        >
                                            <Check
                                                size={16}
                                                aria-hidden="true"
                                                className={isSelected ? 'text-brand' : 'invisible'}
                                            />
                                            <span className={searchable ? 'min-w-0 truncate' : ''} title={option.label}>{option.label}</span>
                                            {prefix && option.count > 0 && <span className="font-semibold text-point">{option.count}</span>}
                                        </button>
                                    </li>
                                );
                            })}
                            {searchable && filteredOptions.length === 0 && <li className="px-3 py-3 text-sm text-gray-500">검색 결과가 없습니다.</li>}
                            {searchable && filteredOptions.length > visibleOptions.length && <li className="px-3 py-2 text-xs text-gray-500">검색어를 입력하면 나머지 클래스도 찾을 수 있습니다.</li>}
                        </ul>
                    </div>
                </>
            )}
        </div>
    );
}

export default Dropdown;
