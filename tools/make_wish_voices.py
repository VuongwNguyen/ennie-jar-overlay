# Makes Ennie's spoken thank-yous for Christmas wishes in the chat (overlay/xmas.js plays one at random when
# someone wishes her a merry Christmas): a Vietnamese voice from Microsoft's online text-to-speech, saved once
# as overlay/media/wish/wish01.mp3 ... and a list of the words in overlay/media/wish/wishes.json, so the live
# needs no internet for them. Needs the edge-tts package (python -m pip install edge-tts). Run from the project
# folder:
#
#     python tools/make_wish_voices.py
import asyncio
import json
import os

import edge_tts

VOICE = "vi-VN-HoaiMyNeural"
# Much higher and quicker than the plain voice, like a small child: Ennie is a puppy.
PITCH, RATE = "+45Hz", "+12%"
WISHES = [
    "Ennie cảm ơn lời chúc của bạn nha! Chúc bạn Giáng sinh thật ấm áp và an lành!",
    "Ô, cảm ơn bạn nhiều lắm! Chúc bạn một mùa Noel ngập tràn niềm vui!",
    "Ennie nhận được lời chúc rồi nè! Chúc bạn Giáng sinh vui vẻ, năm mới thật nhiều may mắn!",
    "Cảm ơn bạn đã chúc Ennie! Mong ông già Noel mang thật nhiều quà đến cho bạn nha!",
    "Hihi, Ennie vui quá! Chúc bạn và gia đình một đêm Noel thật ấm cúng!",
    "Gâu gâu! Cảm ơn bạn nhé! Merry Christmas!",
    "Lời chúc của bạn làm Ennie ấm lòng lắm luôn! Chúc bạn Giáng sinh hạnh phúc!",
    "Ennie chúc lại bạn một mùa Giáng sinh lung linh như cây thông nè!",
    "Cảm ơn bạn nha! Chúc bạn luôn khỏe mạnh và cười thật tươi trong mùa lễ này!",
    "Merry Christmas! Ennie gửi bạn một cái ôm thật ấm giữa trời đông lạnh nè!",
    "Cảm ơn bạn đã ghé chơi và chúc Ennie! Chúc mọi điều ước đêm Noel của bạn đều thành sự thật!",
    "Ennie thương bạn lắm! Chúc bạn một Giáng sinh ngọt ngào như kẹo gậy nha!",
    "Cảm ơn bạn nhiều nhiều! Chúc bạn Noel thật rộn ràng, năm mới thật bình an!",
    "Gâu! Ennie nghe thấy lời chúc của bạn rồi! Chúc bạn Giáng sinh tràn ngập yêu thương!",
    "Cảm ơn bạn nha! Ennie chúc bạn đêm Noel có tuyết rơi thật đẹp và thật nhiều niềm vui!",
    "Bạn dễ thương quá đi! Chúc bạn một mùa lễ hội ấm áp bên những người thân yêu!",
]


async def main():
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "overlay", "media", "wish")
    os.makedirs(out, exist_ok=True)
    listed = []
    for i, words in enumerate(WISHES, 1):
        name = f"wish{i:02d}.mp3"
        file = os.path.join(out, name)
        # Kept when already made; the service sometimes drops a request, so each is tried a few times.
        for attempt in range(5):
            if os.path.exists(file) and os.path.getsize(file) > 0:
                break
            try:
                await edge_tts.Communicate(words, VOICE, pitch=PITCH, rate=RATE).save(file)
            except Exception as error:
                print(name, "failed, trying again:", type(error).__name__)
                if os.path.exists(file):
                    os.remove(file)
                await asyncio.sleep(3 + attempt * 3)
        listed.append({"file": name, "words": words})
        print(name)
        await asyncio.sleep(1)
    with open(os.path.join(out, "wishes.json"), "w", encoding="utf-8") as f:
        json.dump(listed, f, ensure_ascii=False, indent=2)


asyncio.run(main())
