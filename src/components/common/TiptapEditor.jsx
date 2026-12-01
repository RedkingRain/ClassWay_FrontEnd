import { useEffect } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { Bold, Heading2, Heading3, Italic, Link as LinkIcon, List, ListOrdered, Quote, Underline } from 'lucide-react';

// 공백만 있어도 빈 글로 봄 (<p> </p>가 빈 칸 검사를 통과하지 않게)
function toValue(editor) {
    return editor.getText().trim() ? editor.getHTML() : '';
}

// 팀 공용 글쓰기 에디터 (내용은 HTML 글자로 주고받음, 비어 있으면 ''), rich면 강의 본문용 버튼을 더 보여줌
function TiptapEditor({ value, onChange, placeholder = '', limit = 1000, label, disabled = false, rich = false }) {
    const editor = useEditor({
        extensions: [
            // 편집 중에 링크를 누르면 새 창이 열려서 글을 고치기 어려우므로 끔
            StarterKit.configure({ link: { openOnClick: false } }),
            CharacterCount.configure({ limit }),
            Placeholder.configure({ placeholder }),
        ],
        content: value,
        editable: !disabled,
        // v3는 기본으로 다시 그리지 않아서, 글자 수와 툴바 선택 표시가 바로 바뀌게 켜 둠
        shouldRerenderOnTransaction: true,
        editorProps: {
            attributes: {
                role: 'textbox',
                'aria-multiline': 'true',
                'aria-label': label,
                // Tiptap은 띄어쓰기로만 class를 나눠서, 줄바꿈이 섞이면 에러가 남 (한 줄 유지)
                class: 'min-h-48 px-4 py-3 text-sm leading-relaxed text-gray-800 outline-none [&_p]:mb-2 [&_strong]:font-bold [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:font-semibold [&_blockquote]:mb-2 [&_blockquote]:border-l-4 [&_blockquote]:border-gray-200 [&_blockquote]:pl-4 [&_blockquote]:text-gray-500 [&_a]:text-brand [&_a]:underline',
            },
        },
        // 빈 에디터도 <p></p>를 주기 때문에 부모가 빈 칸 검사를 쉽게 하도록 ''로 바꿔 줌
        onUpdate: ({ editor: current }) => {
            onChange(toValue(current));
        },
    });

    // disabled 상태 변경 시 에디터 편집 가능 여부 동기화
    useEffect(() => {
        if (!editor) return;
        editor.setEditable(!disabled);
    }, [editor, disabled]);

    // 부모 값이 바뀌면(불러오기, 비우기) 에디터에 반영. 입력 중에는 value가 에디터 내용과 같아서 덮어쓰지 않음
    useEffect(() => {
        if (!editor) return;
        const current = toValue(editor);
        if ((value ?? '') !== current) {
            editor.commands.setContent(value ?? '', { emitUpdate: false });
        }
    }, [editor, value]);

    if (!editor) return null;

    // 링크는 http, https 주소만 (javascript: 같은 주소가 본문에 들어가지 않게)
    function toggleLink() {
        if (editor.isActive('link')) {
            editor.chain().focus().unsetLink().run();
            return;
        }
        const href = window.prompt('링크 주소를 입력하세요.')?.trim();
        if (!href) return;
        if (!/^https?:\/\//i.test(href)) {
            window.alert('http:// 또는 https://로 시작하는 주소만 넣을 수 있습니다.');
            return;
        }
        // 선택한 글자가 없으면 주소를 그대로 글자로 넣어서 링크로 만듦
        if (editor.state.selection.empty) {
            // 링크 뒤에 이어 치는 글자까지 링크가 되지 않게 다음 입력에서 링크 표시를 뗌
            editor
                .chain()
                .focus()
                .insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] })
                .unsetMark('link')
                .run();
            return;
        }
        editor.chain().focus().setLink({ href }).run();
    }

    const basicTools = [
        { label: '굵게', icon: Bold, name: 'bold', run: () => editor.chain().focus().toggleBold().run() },
        { label: '기울임', icon: Italic, name: 'italic', run: () => editor.chain().focus().toggleItalic().run() },
        { label: '글머리 목록', icon: List, name: 'bulletList', run: () => editor.chain().focus().toggleBulletList().run() },
        { label: '번호 목록', icon: ListOrdered, name: 'orderedList', run: () => editor.chain().focus().toggleOrderedList().run() },
    ];
    const richTools = [
        { label: '소제목', icon: Heading2, name: 'heading', attrs: { level: 2 }, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
        { label: '작은 소제목', icon: Heading3, name: 'heading', attrs: { level: 3 }, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
        { label: '밑줄', icon: Underline, name: 'underline', run: () => editor.chain().focus().toggleUnderline().run() },
        { label: '인용', icon: Quote, name: 'blockquote', run: () => editor.chain().focus().toggleBlockquote().run() },
        { label: '링크', icon: LinkIcon, name: 'link', run: toggleLink },
    ];
    const tools = rich ? [...basicTools, ...richTools] : basicTools;

    return (
        <div>
            <div
                className={`rounded-lg border border-gray-300 ${
                    disabled ? 'bg-gray-50 opacity-75' : 'bg-white focus-within:border-brand'
                }`}
            >
                <div className="flex gap-1 border-b border-gray-200 px-2 py-1.5">
                    {tools.map(({ label: toolLabel, icon: Icon, name, attrs, run }) => (
                        <button
                            key={toolLabel}
                            type="button"
                            onClick={run}
                            disabled={disabled}
                            aria-label={toolLabel}
                            aria-pressed={editor.isActive(name, attrs)}
                            className={`rounded p-1.5 disabled:cursor-not-allowed disabled:opacity-50 ${
                                editor.isActive(name, attrs) ? 'bg-brand-light text-brand' : 'text-gray-500 hover:bg-gray-100'
                            }`}
                        >
                            <Icon size={16} aria-hidden="true" />
                        </button>
                    ))}
                </div>
                {/* 편집 중에는 링크를 눌러도 열리지 않아서, 커서가 링크 위에 있을 때 주소 확인용으로 보여줌 */}
                {rich && editor.isActive('link') && (
                    <div className="flex items-center gap-3 border-b border-gray-200 px-3 py-1.5 text-xs text-gray-500">
                        <span className="truncate">{editor.getAttributes('link').href}</span>
                        <a
                            href={editor.getAttributes('link').href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 text-brand underline"
                        >
                            새 창에서 열기
                        </a>
                    </div>
                )}
                <EditorContent editor={editor} />
            </div>
            <p className="mt-1 text-right text-xs text-gray-400">
                {editor.storage.characterCount.characters()} / {limit}
            </p>
        </div>
    );
}

export default TiptapEditor;