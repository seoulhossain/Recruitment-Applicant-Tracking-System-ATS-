import re
from collections import Counter

STOPWORDS = {
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'in',
    'is', 'it', 'of', 'on', 'or', 'that', 'the', 'to', 'with', 'this', 'these',
    'those', 'we', 'you', 'your', 'our', 'their', 'they', 'i', 'he', 'she', 'them',
}


def extract_keywords(text: str, limit: int = 20) -> list[str]:
    tokens = re.findall(r"[a-zA-Z']+", text.lower())
    filtered = [token for token in tokens if token not in STOPWORDS and len(token) > 2]
    counts = Counter(filtered)
    return [word for word, _ in counts.most_common(limit)]
