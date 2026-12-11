import React from 'react';

import { languages, messages } from '../messages.js';

export default function LanguageSwitcher({
    lang,
    setLang
}) {
    return (
        <nav
            className="language"
            aria-label={messages[lang].language}
        >
            {Object.entries(languages).map(
                ([code, name]) => (
                    <button
                        key={code}
                        type="button"
                        lang={code}
                        aria-pressed={code === lang}
                        onClick={() => setLang(code)}
                    >
                        {name}
                    </button>
                )
            )}
        </nav>
    );
}