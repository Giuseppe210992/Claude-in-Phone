"""Regia delle voci: chi parla e come dice ogni battuta. Le indicazioni sono in inglese perché il motore le segue meglio."""
FILM=" Native Italian speaker, everyday natural Italian diction. Acted like a live-action film scene, talking to someone close by, with small breaths and natural hesitations. Never sounds like reading aloud."
CHI={
'M':"A real Italian girl of about twelve: clear, bright, slightly breathy young voice, curious and brave."+FILM,
'B':"A small, warm, funny man, an old travelling companion: slightly husky, a bit nasal mid-high male voice, chatty, dry humour, big heart."+FILM,
'D':"An Italian man of about seventy-five: gravelly, warm, tired low voice, a village bell-ringer, slow and thoughtful."+FILM,
'E':"An Italian grandmother of about seventy-five: soft, warm, slightly trembling low female voice, tender and wise."+FILM,
'N':"An Italian woman of about forty-five: warm medium female voice, a little hoarse."+FILM,
'T':"An Italian man of about fifty: calm, deep, dry voice, an explorer who has walked for too long."+FILM,
'G':"An ancient giant creature with a human soul: very deep, low, slow male voice, intimate and sorrowful, almost whispered close to the ear."+FILM}
CHI['O']=CHI['D'];CHI['V']=CHI['N'];CHI['X']=CHI['M']
COME={
'c1_inizio':["Sees the abyss for the first time: hushed awe, almost whispering, then a tender smile when she names her grandmother.","Casual, then unsure of himself, a little sheepish.","Quietly moved, reading her grandmother's handwriting slowly, voice softening on the last sentence.","Half joking, then turning serious and low on the last part.","Practical and determined, then small and affectionate on the last sentence.","Cheerful and bossy, then lowers his voice, nervous, as if being watched."],
'c1_fine':["Bursts out happily, warmed up, then surprised by a memory that comes back.","Gentle, puzzled, worried for him.","Quiet, a little ashamed, trailing off.","Warm and resolute, encouraging him, energy picking up."],
'd1':["Shouting in panic while falling through the air.","Shouting with excitement and laughter while falling through the air."],
'c2_inizio':["Wonder, looking up, slow and amazed.","Deadpan, dry humour.","Lowers her voice, remembering a warning, uneasy."],
'c2_eco':["A lost child calling for help in the distance, frightened, but strangely hollow and wrong.","Whispering, alarmed.","Very quiet, frozen with fear.","Hollow, empty, repeating mechanically like a broken memory, eerie.","Sudden urgency, brave, commanding."],
'c2_fine':["Out of breath, relieved, then confused.","Out of breath, amused, smiling.","Long relieved sigh.","Stops to listen, hushed, curious."],
'd2':["Shouting over the wind, impatient like a child on a trip.","Shouting over the wind, amused, playing it down."],
'c3_inizio':["Solemn, as an old proverb, then loses the thread and stops, lost and sad.","Polite, hopeful, a little shy.","Tired and low, a confession; heavy pause before the last words.","Kindly, a small challenge, a hint of a smile."],
'c3_giusto':["Overwhelmed with joy, laughing and crying as he remembers his own name, building up.","Smiling warmly, gently moved.","Weak, shivering, fading voice.","Serious, sorry, explaining gently."],
'c3_risali':["Joyful at first, then stops, worried and tender.","Holding back tears, voice breaking, searching for a memory that is gone.","Very gentle, clumsy tenderness, trying to make her smile."],
'c3_resta':["Tender and firm, giving without hesitation.","Small, touched, almost objecting.","Soft smile, comforting."],
'd3':["Calling over the wind, scared but trying to stay calm.","Shouting over the wind, terrified and funny."],
'c4_inizio':["Too cheerful, fixed smile, then blank and absent, dreamy.","Cautious, polite.","Vague, absent-minded, not sure of anything.","Whispering aside, uneasy.","Thinking aloud, an idea coming, growing hope."],
'c4_fine':["Gasps, remembers her own name, astonished, then grief and love for her sister.","Stunned, slow, bitter disbelief.","Fragile, crying softly, sincere.","Very gentle, caring question.","Takes a breath, decides, calm and grateful through tears."],
'd4':["Peering into the dark, hushed.","Whispering, scared.","Nervous little laugh, whispering."],
'c5_inizio':["A deep wounded plea, slow, enormous sadness.","Gasping in fear.","Trying to sound brave, trembling, then a tiny embarrassed admission on the last word."],
'c5_colpo':["Hurt and bewildered, a single deep mournful question.","Urgent, then compassionate, softly realising the truth."],
'c5_meta':["Realising it slowly, moved, tender towards the giant and her friend.","Softly determined, kind."],
'c5_fine':["Slow, exhausted, tender, a burden carried for ages.","Barely daring to ask, hope and fear.","Slow and gentle, giving good news, almost a caress."],
'd5':["Quiet, lost, small in an immense silence.","Whispering in wonder, discovering it."],
'c6_inizio':["Absorbed in her work, casual, affectionate scolding, without looking up.","Cries out with joy, voice breaking with tears.","Moved, looking at her for the first time in years, then a soft self-mocking laugh.","Shy, formal and funny.","Calm and tired, a painful truth told with love.","Hopeful, an idea, eager.","Serious, gentle, sorrowful, choosing each word."],
'c6_senza':["Confused, heart aching, tears coming, almost whispering."],
'fine_a':["Calm, grown up suddenly, tender and sure.","Holding back tears, trembling whisper.","Smiling through tears.","Affectionate, gruff, trying to be practical while moved."],
'fine_b':["Quiet courage, decided, no jokes this time.","Desperate, pleading, crying.","Gentle and light, hiding the sadness with a smile.","Polite, innocent, cheerful, as if meeting her for the first time.","Crying and smiling at once, very soft."],
'fine_c':["Immense relief, slow deep sigh, finally at peace.","Full of wonder and joy, softly, showing her the sky.","Happy, dreamy, contented.","One word, moved and satisfied, with a smile."],
'gridi':["Short energetic shout while striking.","Short fierce shout to scare a beast.","Short sharp cry of pain.","Short playful effort sound while jumping.","Short alarmed warning shout.","Short delighted exclamation.","A lost child crying for help, hollow and eerie.","Short shout of encouragement."]}
