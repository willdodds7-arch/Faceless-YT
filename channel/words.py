"""Match what was spoken to what was written."""
import re
from difflib import SequenceMatcher

from num2words import num2words

UNITS = {
    "%": "percent", "mph": "miles per hour", "kph": "kilometers per hour", "ft": "feet",
    "km": "kilometers", "kg": "kilograms", "vs": "versus", "&": "and", "okay": "ok",
    # Sound alike, so a listener cannot tell them apart.
    "brake": "break", "brakes": "breaks", "sherelle": "sharelle", "daryl": "darryl", "anymore": "any more",
    "favourite": "favorite",
}


def normalise(text):
    """Reduce text to comparable spoken words: '193 mph.' and '193 miles per hour' agree."""
    text = text.lower().replace("’", "'").replace("%", " % ").replace("&", " & ")
    text = re.sub(r"\b(?:[gj][' -]?|gid)day\b", "gday", text)  # Speech recognition spells G'day many ways.
    text = re.sub(r"\$([\d,.]*\d)( (?:thousand|million|billion))?", r"\1\2 dollars", text)
    text = re.sub(r"(?<=\d),(?=\d{3})", "", text)
    text = re.sub(r"\b([a-z])\.(?=[a-z]\b)", r"\1", text)  # a.m. -> am
    tokens = []
    for raw in re.findall(r"%|&|\d+(?:\.\d+)?(?:st|nd|rd|th)?|[a-z]+(?:'[a-z]+)?", text):
        number = re.fullmatch(r"(\d+(?:\.\d+)?)(st|nd|rd|th)?", raw)
        if number:
            value = float(number[1]) if "." in number[1] else int(number[1])
            raw = num2words(value, to="ordinal" if number[2] else "cardinal")
        else:
            raw = UNITS.get(raw, raw)
        tokens += [t for t in re.findall(r"[a-z]+", raw.replace("'", "")) if t != "and"]
    return tokens


def _as_written(heard, text):
    """Undo two habits of speech recognition that only change how a number is written down.

    "$223" then "million" is "223 million dollars" when spoken, and "7.28" is a time if the script has "7:28".
    """
    clock = set(re.findall(r"\b\d{1,2}:\d\d\b", text))
    joined = []
    for word, start, end in heard:
        if joined and re.fullmatch(r"\$[\d,.]*\d", joined[-1][0]) and re.match(r"(thousand|million|billion)\b", word.lower()):
            joined[-1] = (f"{joined[-1][0]} {word}", joined[-1][1], end)
            continue
        time = re.sub(r"\b(\d{1,2})\.(\d\d)\b", r"\1:\2", word)
        joined.append((time if set(re.findall(r"\d+:\d+", time)) & clock else word, start, end))
    return joined


def align(text, heard):
    """Time each written word.

    `heard` is a list of (word, start, end) from speech recognition. Returns
    (words, matched, total), where words are {"word", "start", "end"} with None
    times for words that were not recognised.
    """
    written = text.split()
    script, owner = [], []
    for index, word in enumerate(written):
        for token in normalise(word):
            script.append(token)
            owner.append(index)
    spoken, times = [], []
    for word, start, end in _as_written(heard, text):
        for token in normalise(word):
            spoken.append(token)
            times.append((start, end))
    words = [{"word": word, "start": None, "end": None} for word in written]
    matched = 0
    for a, b, size in SequenceMatcher(None, script, spoken, autojunk=False).get_matching_blocks():
        matched += size
        for offset in range(size):
            word = words[owner[a + offset]]
            start, end = times[b + offset]
            word["start"] = start if word["start"] is None else word["start"]
            word["end"] = end
    return words, matched, max(len(script), len(spoken))


def fill_gaps(words, start, end):
    """Give unrecognised words a share of the time between their neighbours."""
    index = 0
    while index < len(words):
        if words[index]["start"] is not None:
            index += 1
            continue
        stop = index
        while stop < len(words) and words[stop]["start"] is None:
            stop += 1
        left = words[index - 1]["end"] if index else start
        right = words[stop]["start"] if stop < len(words) else end
        right = max(right, left)
        step = (right - left) / (stop - index)
        for offset in range(index, stop):
            words[offset]["start"] = left + step * (offset - index)
            words[offset]["end"] = left + step * (offset - index + 1)
        index = stop
    return words


def share_times(words):
    """Speech recognition can hear several words as one, such as "$223 million". Give each its part, by length."""
    index = 0
    while index < len(words):
        start, end = words[index]["start"], words[index]["end"]
        stop = index + 1
        while stop < len(words) and (words[stop]["start"], words[stop]["end"]) == (start, end):
            stop += 1
        sizes = [len("".join(normalise(word["word"]))) or 1 for word in words[index:stop]]
        for offset in range(index, stop):
            words[offset]["start"] = start + (end - start) * sum(sizes[: offset - index]) / sum(sizes)
            words[offset]["end"] = start + (end - start) * sum(sizes[: offset - index + 1]) / sum(sizes)
        index = stop
    return words
