document.addEventListener('DOMContentLoaded', () => {
    // 사용자가 제공한 API 키 세팅
    let apiKey = "AIzaSyAnV3krmg6G6MiASX2V9h72Mrh-JCpWa3k";
    localStorage.setItem('gemini_api_key', apiKey);

    const inputField = document.getElementById('ai-input');
    const submitBtn = document.getElementById('ai-submit');
    const chatContainer = document.getElementById('chat-container');
    const welcomeScreen = document.getElementById('welcome-screen');
    const chips = document.querySelectorAll('.chip');
    
    // Auto-resize textarea
    inputField.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
        if(this.value.trim() === '') submitBtn.disabled = true;
        else submitBtn.disabled = false;
    });

    const escapeHTML = (str) => {
        return str.replace(/[&<>'"]/g, tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag));
    };

    const fetchAIResponse = async (text) => {
        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: text }] }]
                })
            });

            if (!response.ok) {
                let errorDetails = `상태 코드 ${response.status}`;
                try {
                    const errorJson = await response.json();
                    if (errorJson.error && errorJson.error.message) errorDetails += ` - ${errorJson.error.message}`;
                } catch(e) {}
                return `[오류] API 호출 실패\n${errorDetails}`;
            }

            const data = await response.json();
            return data.candidates[0].content.parts[0].text;
        } catch (error) {
            return "[에러] 네트워크 오류가 발생했습니다.";
        }
    };

    const addMessageRow = (text, sender, imageUrl = null) => {
        if (welcomeScreen) welcomeScreen.style.display = 'none';

        const row = document.createElement('div');
        row.className = `message-row ${sender}`;
        
        let avatarInner = sender === 'user' ? '<i class="fa-solid fa-user"></i>' : '✨';
        
        row.innerHTML = `
            ${sender === 'ai' ? `<div class="message-avatar ai-avatar">${avatarInner}</div>` : ''}
            <div class="message-bubble"></div>
            ${sender === 'user' ? `<div class="message-avatar user-avatar">${avatarInner}</div>` : ''}
        `;

        const bubble = row.querySelector('.message-bubble');
        
        if(text === 'typing') {
            bubble.innerHTML = '<span class="typing-indicator">생각 중...</span>';
            bubble.id = 'current-typing-bubble';
        } else {
            bubble.innerHTML = escapeHTML(text).replace(/\n/g, '<br>');
        }

        // Removed image logic

        chatContainer.appendChild(row);
        chatContainer.scrollTop = chatContainer.scrollHeight;
        return row;
    };

    const handleGenerate = async (text) => {
        if (!text.trim()) return;

        inputField.value = '';
        inputField.style.height = 'auto'; 
        inputField.disabled = true;
        submitBtn.disabled = true;

        addMessageRow(text, 'user');

        const typingRow = addMessageRow('typing', 'ai');
        const typingBubble = typingRow.querySelector('#current-typing-bubble');

        const aiResponseText = await fetchAIResponse(text);

        typingBubble.innerHTML = escapeHTML(aiResponseText).replace(/\n/g, '<br>');
        typingBubble.removeAttribute('id');

        inputField.disabled = false;
        inputField.focus();
        chatContainer.scrollTop = chatContainer.scrollHeight;
    };

    submitBtn.addEventListener('click', () => {
        handleGenerate(inputField.value);
    });

    inputField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleGenerate(inputField.value);
        }
    });

    // Chip (Suggestion Card) click like Claude
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            const paragraph = chip.querySelector('p');
            if(paragraph) {
                // Submit directly
                handleGenerate(paragraph.textContent);
            }
        });
    });
});
