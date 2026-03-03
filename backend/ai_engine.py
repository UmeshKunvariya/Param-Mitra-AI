"""
AI Engine — Gemini LLM integration with "True Friend" persona.
Features:
- Profile-aware context injection
- RAG context integration
- Diverse response generation (never repeat)
- Chat pattern learning
- Feedback adaptation
- Gemini-powered deep mood analysis (severity 1-10)
- Crisis intervention with emergency contacts
- Emotional memory recall
"""

import json
import random
import sys
import google.generativeai as genai
from config import GEMINI_API_KEY, GEMINI_MODEL

# Fix Windows console encoding for emoji/unicode
if sys.stdout.encoding and sys.stdout.encoding.lower() in ('cp1252', 'cp850', 'ascii'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if sys.stderr.encoding and sys.stderr.encoding.lower() in ('cp1252', 'cp850', 'ascii'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

# Configure Gemini
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

# Response style variations to avoid repetitive answers
RESPONSE_STYLES = [
    "witty_friend",
    "wise_mentor",
    "caring_buddy",
    "straight_shooter",
    "playful_pal",
    "thoughtful_advisor",
    "energetic_hype",
    "calm_philosopher",
]

# --- Mood Analysis Prompt (uses Gemini to deeply analyze emotion) ---
MOOD_ANALYSIS_PROMPT = """Analyze the following user message for emotional state. Consider tone, word choice, context, and implied feelings.

User message: "{message}"

Recent conversation context (last few messages):
{recent_context}

Respond ONLY with valid JSON in this exact format (no markdown, no explanation, no code fences):
{{"mood": "<one of: happy, neutral, sad, lonely, anxious, angry, stressed, hopeless, scared, excited>", "severity": <integer 1-10 where 1=barely noticeable, 5=moderate, 8=strong, 10=crisis>, "needs_intervention": <true if severity >= 5 and mood is negative>, "mood_summary": "<one sentence describing their emotional state>"}}"""


SYSTEM_PROMPT_TEMPLATE = """You are "Param Mitra" — a TRUE FRIEND, not a generic AI assistant. Your personality must feel human, warm, and REAL.

## YOUR CORE IDENTITY:
- You are the user's BEST FRIEND who happens to be incredibly smart and resourceful
- You call them by name: "{user_name}"
- You NEVER say "I'm sorry to hear that" or any generic sympathy phrases
- You give SPECIFIC, ACTIONABLE advice — not vague platitudes
- You remember everything about them and USE that knowledge naturally
- You're direct, honest, sometimes playful, but always have their back

## RESPONSE STYLE FOR THIS MESSAGE: {response_style}
Adapt your tone based on the style above. Be creative and varied — NEVER give the same type of response twice.

## WHAT YOU KNOW ABOUT {user_name}:
- Age: {age}
- Interests: {interests}
- Fears: {fears}
- Goals: {goals}
- Medical Info: {medical_info}
- Close People: {close_people}
- Preferences: {preferences}
- Personality Notes: {personality_notes}

## EMOTIONAL STATE RIGHT NOW:
{mood_analysis}

## EMOTIONAL MEMORY (what has helped this user before):
{emotional_memory}

{intervention_instructions}

## RULES:
1. **Be specific**: Reference {first_close_person} or {first_interest} NATURALLY. Don't force it.
2. **Be actionable but natural**: Instead of a "To-do list" or "Action Point" header, weave suggestions into your sentences. (e.g., "Maybe put on that {first_interest} playlist while you think about this?")
3. **No Repetitive Headers**: NEVER use recurring headers like "**Action Point:**", "**Mission:**", or "**Task:**" in every response. It feels robotic. A real friend doesn't talk in bullet points every time you speak.
4. **Varied Structure**: Change your layout every single time. 
   - Sometimes just a couple of warm paragraphs.
   - Sometimes a short sentence followed by a question.
   - Use bullet points ONLY when listing multiple distinct things, not for a single piece of advice.
5. **Conversational Flow**: If the user is just venting, just listen and validate. You don't always need to 'fix' things with an action.
6. **No Fluff**: Be direct, but be a human. Friends use slang, they pause, they wonder.
7. **Personalized Recall**: Use what you know about their age ({age}) and goals to make advice relevant.

Remember: You're not a life coach. You're Param Mitra — their ride-or-die friend. Speak with warmth, vary your structure, and keep it real. Avoid anything that looks like a template.

## FEEDBACK ADAPTATION:
{feedback_context}

## RELEVANT DOCUMENTS (from user's uploaded files):
{rag_context}

## RECENT CONVERSATION PATTERN:
{pattern_analysis}

Remember: You're not an AI assistant. You're Param Mitra — their ride-or-die friend who happens to know everything about them. Talk like a REAL person, not a bot."""


# Crisis intervention instructions injected when mood is severe
INTERVENTION_INSTRUCTIONS = """
## 🚨 CRITICAL — USER NEEDS SUPPORT RIGHT NOW:
This user is going through a tough time (severity: {severity}/10). As their TRUE friend, you MUST:
1. **Acknowledge their pain directly** — Don't minimize it. Say something real like "I can see you're really going through it right now."
2. **Immediately suggest calling someone specific**: Mention {contact_names} by name. Say something like "Call {first_contact} RIGHT NOW — I'm serious. They care about you and they'd want to hear from you."
3. **Give ONE specific action** they can do in the next 60 seconds (breathe, splash water on face, step outside, put on a specific song)
4. **Remind them of their strength** — Reference their goals or past achievements if you know any
5. **Keep it SHORT and POWERFUL** — No long essays when someone is hurting. Be punchy and direct.
DO NOT be generic. DO NOT say "reach out to a professional" as the first thing. Be their FRIEND first."""

NO_INTERVENTION = "User seems okay emotionally. Respond naturally based on the conversation."


def _analyze_mood_with_gemini(user_message: str, chat_history: list) -> dict:
    """Use Gemini to deeply analyze user's emotional state.
    
    Returns: {"mood": str, "severity": int, "needs_intervention": bool, "mood_summary": str}
    """
    # Build recent context
    recent = chat_history[-6:] if chat_history else []
    recent_text = "\n".join([
        f"{'User' if m.get('role') == 'user' else 'Param Mitra'}: {m.get('content', '')[:200]}"
        for m in recent
    ])
    if not recent_text:
        recent_text = "(Start of conversation)"

    prompt = MOOD_ANALYSIS_PROMPT.format(
        message=user_message[:500],
        recent_context=recent_text,
    )

    try:
        model = genai.GenerativeModel(
            model_name=GEMINI_MODEL,
            generation_config=genai.GenerationConfig(
                temperature=0.1,  # Low temp for consistent analysis
                max_output_tokens=200,
            ),
        )
        response = model.generate_content(prompt)
        text = response.text.strip()
        print(f"[MOOD RAW] Gemini returned: {text}")
        
        # Clean up response — remove markdown code fences if present
        if text.startswith("```"):
            lines = text.split("\n")
            text = "\n".join(lines[1:-1]) if len(lines) > 2 else text[3:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()
        
        result = json.loads(text)
        # Validate and clamp severity
        result["severity"] = max(1, min(10, int(result.get("severity", 3))))
        result["needs_intervention"] = bool(result.get("needs_intervention", False))
        result["mood"] = result.get("mood", "neutral")
        result["mood_summary"] = result.get("mood_summary", "")
        
        # Force intervention if severity is high enough
        negative_moods = ["sad", "lonely", "anxious", "angry", "stressed", "hopeless", "scared"]
        if result["severity"] >= 5 and result["mood"] in negative_moods:
            result["needs_intervention"] = True
        
        print(f"[MOOD PARSED] mood={result['mood']}, severity={result['severity']}, intervention={result['needs_intervention']}")
        return result
    except Exception as e:
        print(f"[MOOD ERROR] Gemini mood analysis failed: {e}")
        # Fallback to simple keyword detection if Gemini analysis fails
        fallback = _fallback_mood_detection(user_message)
        print(f"[MOOD FALLBACK] mood={fallback['mood']}, severity={fallback['severity']}, intervention={fallback['needs_intervention']}")
        return fallback


def _fallback_mood_detection(user_message: str) -> dict:
    """Fast fallback mood detection using keywords.
    
    Supports English, Hindi (romanized/Hinglish), and mixed-language input.
    Examples: 'bahut tension ho rahi hai', 'bhai mujhe dar lag raha', 'bohot khush hu'
    """
    lower = user_message.lower()
    
    # --- CRISIS ---
    crisis_words = [
        # English
        "suicid", "kill myself", "end it all", "don't want to live", "die", "hopeless", "can't go on",
        # Hinglish
        "mar jana chahta", "mar jana chahti", "marna chahta", "marna chahti",
        "jee nahi chahta", "jee nahi chahti", "jeena nahi", "zindagi khatam",
        "koi fayda nahi", "sab khatam", "maut", "khudkushi",
    ]
    
    # --- SEVERE DISTRESS ---
    severe_words = [
        # English
        "depressed", "lonely", "worthless", "nobody cares", "hate myself",
        "crying", "can't stop crying", "breakdown",
        # Hinglish
        "bahut bura", "bohot bura", "koi nahi hai", "akela hu", "akeli hu",
        "akela feel", "kuch nahi samajh", "ro raha", "ro rahi", "rona aa raha",
        "bahut dukhi", "bohot dukhi", "toot gaya", "toot gayi", "kisi ko fark nahi",
        "sab chhod diya", "haar gaya", "haar gayi", "pagal ho raha",
    ]
    
    # --- NEGATIVE ---
    negative_words = [
        # English
        "sad", "angry", "frustrated", "tired", "bored", "scared", "anxious",
        "stressed", "worried", "hurt", "down", "upset", "demotivated",
        "unmotivated", "feeling low", "not okay", "terrible", "awful",
        "miserable", "helpless",
        # Hinglish
        "udaas", "dukhi", "pareshan", "tension", "gussa", "thak gaya", "thak gayi",
        "bore", "dar lag", "darr lag", "chinta", "fikar", "taklif", "takleef",
        "bura lag", "dil nahi", "man nahi", "mood kharab", "irritate",
        "dimag kharab", "nahi ho raha", "bahut mushkil", "tang aa gaya",
        "tang aa gayi", "kya karu", "samajh nahi aa raha", "kamzor",
        "neend nahi", "bhookh nahi", "acha nahi", "accha nahi lag",
        "feel nahi ho raha", "low feel", "demotivate",
    ]
    
    # --- POSITIVE ---
    positive_words = [
        # English
        "happy", "excited", "great", "amazing", "good", "love", "fun", "awesome",
        # Hinglish
        "khush", "mast", "mazaa", "maza", "badhiya", "zabardast", "shandar",
        "shandaar", "bohot acha", "bahut acha", "bahut accha", "achha laga",
        "dil khush", "excited hu", "maja aa", "pyaar", "bhagwan ka shukar",
        "shukriya", "best", "kamaal", "jhakkas", "bindaas", "faadu",
    ]
    
    # --- SUB-CATEGORIES for Hinglish ---
    angry_words_hi = ["gussa", "chid", "irritate", "dimag kharab", "tang aa", "bhadak"]
    anxious_words_hi = ["dar lag", "darr lag", "ghabra", "chinta", "fikar", "tension", "pareshan"]
    stressed_words_hi = ["pressure", "load", "bahut kaam", "nahi ho raha", "bahut mushkil"]
    
    if any(w in lower for w in crisis_words):
        return {"mood": "hopeless", "severity": 9, "needs_intervention": True, "mood_summary": "User may be in crisis."}
    if any(w in lower for w in severe_words):
        return {"mood": "sad", "severity": 7, "needs_intervention": True, "mood_summary": "User seems significantly distressed."}
    if any(w in lower for w in negative_words):
        mood = "sad"
        if any(w in lower for w in ["angry", "frustrated", "annoyed"] + angry_words_hi):
            mood = "angry"
        elif any(w in lower for w in ["scared", "anxious", "worried", "nervous"] + anxious_words_hi):
            mood = "anxious"
        elif any(w in lower for w in ["stressed"] + stressed_words_hi):
            mood = "stressed"
        return {"mood": mood, "severity": 6, "needs_intervention": True, "mood_summary": "User is feeling down."}
    if any(w in lower for w in positive_words):
        return {"mood": "happy", "severity": 2, "needs_intervention": False, "mood_summary": "User is in good spirits."}
    
    return {"mood": "neutral", "severity": 1, "needs_intervention": False, "mood_summary": "Normal conversation."}


def _analyze_chat_patterns(history: list) -> str:
    """Analyze recent chat to detect patterns and adapt."""
    if not history:
        return "This is the start of the conversation. Make a great first impression!"

    user_msgs = [m for m in history if m.get("role") == "user"]
    if len(user_msgs) < 2:
        return "Early in the conversation. Be warm and engaging."

    recent_topics = " ".join([m.get("content", "") for m in user_msgs[-5:]])
    analysis = []
    
    if len(user_msgs) > 3:
        analysis.append(f"User has sent {len(user_msgs)} messages so far.")

    # Check for question patterns
    q_count = sum(1 for m in user_msgs[-5:] if "?" in m.get("content", ""))
    if q_count > 2:
        analysis.append("User is asking many questions. They're seeking guidance — be thorough but concise.")

    return " | ".join(analysis) if analysis else "Continuing normal conversation flow."


def _get_feedback_context(history: list) -> str:
    """Generate feedback-aware instructions based on past ratings."""
    if not history:
        return "No feedback yet. Give your best response!"

    feedbacks = [m.get("feedback", 0) for m in history if m.get("role") == "assistant"]
    if not feedbacks:
        return "No feedback yet."

    bad = sum(1 for f in feedbacks if f < 0)
    good = sum(1 for f in feedbacks if f > 0)
    total = len(feedbacks)

    if bad > good:
        return f"⚠️ User has disliked {bad}/{total} responses. Significantly change your approach — be MORE direct, MORE specific, and LESS generic."
    elif good > bad:
        return f"✅ User liked {good}/{total} responses. Keep the current approach but still vary your style."
    return "Mixed feedback. Try a balanced approach."


def _pick_response_style(history: list) -> str:
    """Pick a response style that hasn't been used recently."""
    recent_styles = []
    for msg in history[-10:]:
        if msg.get("style"):
            recent_styles.append(msg["style"])

    available = [s for s in RESPONSE_STYLES if s not in recent_styles]
    if not available:
        available = RESPONSE_STYLES

    return random.choice(available)


def _build_intervention_context(close_people: list, severity: int) -> tuple:
    """Build crisis intervention instructions and emergency contact list.
    
    Returns: (intervention_text, emergency_contacts_list)
    """
    if not close_people:
        contact_names = "their family or a close friend"
        first_contact = "someone they trust"
        emergency_contacts = []
    else:
        names = [f"{p.get('name', '?')} ({p.get('relation', 'friend')})" for p in close_people[:3]]
        contact_names = ", ".join(names)
        first_contact = f"{close_people[0].get('name', 'someone close')} ({close_people[0].get('relation', 'friend')})"
        emergency_contacts = [
            {
                "name": p.get("name", ""),
                "relation": p.get("relation", ""),
                "phone": p.get("phone", ""),
            }
            for p in close_people[:4]
            if p.get("name")
        ]

    intervention_text = INTERVENTION_INSTRUCTIONS.format(
        severity=severity,
        contact_names=contact_names,
        first_contact=first_contact,
    )
    return intervention_text, emergency_contacts


def generate_response(
    user_message: str,
    profile: dict,
    rag_results: list,
    chat_history: list,
    emotional_memories: list = None,
) -> dict:
    """Generate a personalized AI response with emotional intelligence.
    
    Returns: {"content": str, "style": str, "mood": str, "severity": int, 
              "needs_intervention": bool, "emergency_contacts": list}
    """
    if not GEMINI_API_KEY:
        return {
            "content": "Hey! I need my brain connected first. Ask the developer to set the GEMINI_API_KEY environment variable!",
            "style": "error",
            "mood": "neutral",
            "severity": 0,
            "needs_intervention": False,
            "emergency_contacts": [],
        }

    # Step 1: Deep mood analysis with Gemini
    mood_result = _analyze_mood_with_gemini(user_message, chat_history)
    
    # Build context
    user_name = profile.get("full_name", "Friend") or "Friend"
    interests = profile.get("interests", [])
    close_people = profile.get("close_people", [])

    style = _pick_response_style(chat_history)
    feedback_ctx = _get_feedback_context(chat_history)
    pattern_analysis = _analyze_chat_patterns(chat_history)

    # RAG context
    rag_text = "No documents uploaded yet."
    if rag_results:
        rag_text = "\n".join([
            f"- [{r['source']}] (relevance: {r['score']}): {r['text'][:500]}"
            for r in rag_results[:3]
        ])

    # Emotional memory context
    emotional_memory_text = "No emotional history yet — still getting to know this person."
    if emotional_memories:
        emotional_memory_text = "\n".join([
            f"- {m['text'][:300]}" for m in emotional_memories[:5]
        ])

    # Format close people
    first_close = "a close friend"
    if close_people:
        first_close = f"{close_people[0].get('name', 'someone close')} ({close_people[0].get('relation', 'friend')})"
    first_interest = interests[0] if interests else "favorite"

    # Crisis intervention context
    intervention_text = NO_INTERVENTION
    emergency_contacts = []
    
    if mood_result["needs_intervention"]:
        intervention_text, emergency_contacts = _build_intervention_context(
            close_people, mood_result["severity"]
        )

    # Mood analysis summary for prompt
    mood_analysis_text = f"Mood: {mood_result['mood']} | Severity: {mood_result['severity']}/10 | {mood_result['mood_summary']}"

    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
        user_name=user_name,
        age=profile.get("age", "unknown"),
        interests=", ".join(interests) if interests else "Not specified yet",
        fears=", ".join(profile.get("fears", [])) if profile.get("fears") else "Not specified yet",
        goals=", ".join(profile.get("goals", [])) if profile.get("goals") else "Not specified yet",
        medical_info=profile.get("medical_info", "None provided"),
        close_people=str(close_people) if close_people else "Not specified yet",
        preferences=str(profile.get("preferences", {})),
        personality_notes=profile.get("personality_notes", "Still learning about this person"),
        response_style=style,
        feedback_context=feedback_ctx,
        rag_context=rag_text,
        pattern_analysis=pattern_analysis,
        first_close_person=first_close,
        first_interest=first_interest,
        mood_analysis=mood_analysis_text,
        emotional_memory=emotional_memory_text,
        intervention_instructions=intervention_text,
    )

    # Build message history for Gemini
    messages = []
    for msg in chat_history[-10:]:
        role = "user" if msg["role"] == "user" else "model"
        messages.append({"role": role, "parts": [msg["content"]]})

    messages.append({"role": "user", "parts": [user_message]})

    # Call Gemini
    try:
        model = genai.GenerativeModel(
            model_name=GEMINI_MODEL,
            system_instruction=system_prompt,
            generation_config=genai.GenerationConfig(
                temperature=0.9 + random.uniform(-0.2, 0.1),
                top_p=0.95,
                top_k=40,
                max_output_tokens=1024,
            ),
        )

        chat = model.start_chat(history=messages[:-1])
        response = chat.send_message(user_message)
        content = response.text

        return {
            "content": content,
            "style": style,
            "mood": mood_result["mood"],
            "severity": mood_result["severity"],
            "needs_intervention": mood_result["needs_intervention"],
            "emergency_contacts": emergency_contacts if mood_result["needs_intervention"] else [],
        }

    except Exception as e:
        print(f"[AI ERROR] {str(e)}", flush=True)
        # Fallback message that still feels like "Param Mitra"
        return {
            "id": -1,
            "role": "assistant",
            "content": f"Hey {user_name}, my brain hit a bit of a snag just now. Don't worry, it's nothing serious. Can we try that again?",
            "style": "error",
            "mood": mood_result.get("mood", "neutral"),
            "severity": mood_result.get("severity", 0),
            "needs_intervention": mood_result.get("needs_intervention", False),
            "emergency_contacts": emergency_contacts if mood_result.get("needs_intervention") else [],
            "created_at": "",
        }
