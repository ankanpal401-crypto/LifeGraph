
import re


KNOWN_CONCEPTS = {
    # Programming
    "python": ("technology", "Python"),
    "fastapi": ("technology", "FastAPI"),
    "flask": ("technology", "Flask"),
    "django": ("technology", "Django"),
    "javascript": ("technology", "JavaScript"),
    "typescript": ("technology", "TypeScript"),
    "react": ("technology", "React"),
    "node.js": ("technology", "Node.js"),
    "mongodb": ("database", "MongoDB"),
    "sqlite": ("database", "SQLite"),
    "mysql": ("database", "MySQL"),
    "postgresql": ("database", "PostgreSQL"),
    "html": ("technology", "HTML"),
    "css": ("technology", "CSS"),
    "api": ("concept", "API"),
    "backend": ("concept", "Backend"),
    "frontend": ("concept", "Frontend"),
    "java": ("technology", "Java"),
    "c++": ("technology", "C++"),
    "c programming": ("technology", "C Programming"),

    # Artificial Intelligence
    "machine learning": ("concept", "Machine Learning"),
    "deep learning": ("concept", "Deep Learning"),
    "artificial intelligence": ("concept", "Artificial Intelligence"),
    "data science": ("concept", "Data Science"),
    "neural network": ("concept", "Neural Network"),
    "natural language processing": ("concept", "Natural Language Processing"),

    # Sports
    "football": ("topic", "Football"),
    "cricket": ("topic", "Cricket"),
    "basketball": ("topic", "Basketball"),
    "tennis": ("topic", "Tennis"),
    "world cup": ("topic", "World Cup"),
    "olympics": ("topic", "Olympics"),
    "fifa": ("topic", "FIFA"),

    # History
    "history": ("topic", "History"),
    "world war": ("topic", "World War"),
    "ancient civilization": ("topic", "Ancient Civilization"),
    "french revolution": ("topic", "French Revolution"),
    "indian independence": ("topic", "Indian Independence"),

    # Science and space
    "space": ("topic", "Space"),
    "astronomy": ("topic", "Astronomy"),
    "physics": ("topic", "Physics"),
    "chemistry": ("topic", "Chemistry"),
    "biology": ("topic", "Biology"),
    "solar system": ("topic", "Solar System"),
    "universe": ("topic", "Universe"),
    "black hole": ("topic", "Black Hole"),
    "planet": ("topic", "Planet"),

    # Arts and entertainment
    "music": ("topic", "Music"),
    "painting": ("topic", "Painting"),
    "photography": ("topic", "Photography"),
    "cinema": ("topic", "Cinema"),
    "movies": ("topic", "Movies"),
    "literature": ("topic", "Literature"),
    "psychology": ("topic", "Psychology"),
    "philosophy": ("topic", "Philosophy"),
}


def extract_concepts(text, custom_topics=None):
    """
    Extract recognized concepts from text and merge them
    with user-selected custom topics.

    Returns unique concepts with their display names and types.
    """

    extracted = []
    seen = set()

    def add_concept(name, node_type):
        clean_name = str(name).strip()

        if not clean_name or len(clean_name) > 255:
            return

        normalized_name = clean_name.casefold()

        if normalized_name in seen:
            return

        seen.add(normalized_name)

        extracted.append({
            "name": clean_name,
            "node_type": node_type
        })

    # Detect recognized concepts in memory text.
    normalized_text = (text or "").casefold()

    for concept, (node_type, display_name) in KNOWN_CONCEPTS.items():
        pattern = r"(?<!\w)" + re.escape(concept) + r"(?!\w)"

        if re.search(pattern, normalized_text):
            add_concept(display_name, node_type)

    # Add topics explicitly selected by the user.
    for topic in custom_topics or []:
        add_concept(topic, "topic")

    return extracted
