const sapphireCare = 'Ask about treatments before choosing a cleaning method. Use a soft cloth and store separately from other jewellery.';
const gentleCare = 'Keep the stone away from harsh cleaners and hard knocks. Ask the jeweller about care for the specific stone and setting.';
const entries = [
  ['Blue sapphire','Sapphires','#264c9a','9','From soft cornflower to vivid deep blue. Look at the stone in the light you expect to wear it in.','blue-sapphire'],
  ['Yellow sapphire','Sapphires','#cb9233','9','A spectrum from pale lemon to golden yellow. Compare the colour beside the metal that will hold it.','yellow-sapphire'],
  ['Pink sapphire','Sapphires','#c15a82','9','Soft rose and expressive fuchsia tones offer very different characters in the same setting.','pink-sapphire'],
  ['Teal sapphire','Sapphires','#21857c','9','Blue and green tones can appear stronger from different angles.'],
  ['Black sapphire','Sapphires','#263044','9','A dark stone with a restrained surface lustre.'],
  ['Padparadscha','Sapphires','#d66c62','9','A pink-orange sapphire variety. Discuss colour preference and sourcing before committing to a design.'],
  ['Diamond','Precious classics','#b5bcc8','10','Compare the cut and proportions in everyday lighting. A setting can change how the stone reads on the hand.','diamond'],
  ['Ruby','Precious classics','#b62448','9','An expressive red stone that ranges from bright pinkish red to deeper hues.','ruby'],
  ['Emerald','Precious classics','#208058','7.5–8','A richly coloured green stone. Inclusions and treatments matter for wear and care.','emerald'],
  ['Pearl','Precious classics','#d3bfa5','2.5–3','Look for a soft lustre and surface character. Wipe gently after wearing and store apart from harder materials.'],
  ['Alexandrite','Rare & distinctive','#4c8371','8.5','Known for a change in colour under different light sources.'],
  ['Tanzanite','Rare & distinctive','#5755ab','6–7','A blue-violet stone that can show different tones at different angles.'],
  ['Spinel','Rare & distinctive','#9d386c','8','Available in colours ranging from blue and grey to pink and red.'],
  ['Tsavorite','Rare & distinctive','#218551','7–7.5','A green variety of garnet, from fresh medium green to more saturated shades.'],
  ['Tourmaline','Rare & distinctive','#b45176','7–7.5','An extensive colour range. Ask about variations before matching stones for a pair.'],
  ['Garnet','Rare & distinctive','#962643','6.5–7.5','A family of gemstones with colours beyond deep red, including orange and green.'],
  ['Aquamarine','Colourful stones','#6aa9bb','7.5–8','A pale blue to blue-green stone. Protect it from harder materials and hard impacts.'],
  ['Amethyst','Colourful stones','#7d518c','7','A purple variety of quartz. Observe colour in both shade and daylight.'],
  ['Opal','Colourful stones','#abb9a8','5–6.5','Colour can shift with viewing angle. Discuss a protective setting and gentle cleaning.'],
  ['Topaz','Colourful stones','#628baf','8','A gemstone with a wide range of colours. Ask how the chosen setting protects its edges.'],
  ['Citrine','Colourful stones','#b48537','7','A yellow to orange quartz that pairs well with both pale and warm metals.'],
  ['Turquoise','Colourful stones','#339a9a','5–6','An opaque blue-green stone. Keep it away from cosmetics and cleaning chemicals.']
];
export const gemstones = entries.map(([name,family,colour,hardness,description,image]) => ({
  name, family, colour, hardness, description, image: 'gem-'+(image||name.toLowerCase().replaceAll(' ','-')),
  care: name.includes('sapphire') || name==='Padparadscha' || name==='Ruby' ? sapphireCare : gentleCare
}));
export const birthstones = [
  ['January','Garnet'],['February','Amethyst'],['March','Aquamarine'],['April','Diamond'],['May','Emerald'],
  ['June','Pearl','Alexandrite'],['July','Ruby'],['August','Spinel'],['September','Blue sapphire'],
  ['October','Opal','Tourmaline'],['November','Topaz','Citrine'],['December','Tanzanite','Turquoise']
];
export const shapes = ['Round','Oval','Cushion','Emerald','Pear','Princess','Heart','Marquise','Radiant','Asscher'];
