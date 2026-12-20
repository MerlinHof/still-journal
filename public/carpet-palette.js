/* Categorical answers need hue contrast, not a good/bad scale. A few
 * historical defaults are remapped for plots only; edited palettes, saved
 * answer labels, and existing continuous/numeric gradients stay as they were. */
const categorical = {
  'lasting-emotions': [
    ['#dab777','#93a593','#c6909e','#b9ac79','#9dba92','#cf9b7c','#7fa8a7','#ac96b2','#d5a5ae','#a4bbad','#869fb8','#9e9ab3','#c5a187','#be8f80','#b27373','#97869d','#9ba5a5','#8c8cb5'],
    ['#e1b254','#629792','#bc6d8d','#be925f','#87a65a','#a77350','#53aabd','#875f99','#e7a9be','#abc8a8','#6889c1','#8a92a4','#be9fc2','#ca886e','#a65572','#585477','#9e9a80','#6265b1']
  ],
  'cry-reason': [
    ['#a4b5c6','#b6a1c8','#a8baa1','#d8cba2','#b1b1aa'],
    ['#6789bd','#946aaf','#ccab62','#65a198','#a59ca7']
  ],
  // The mixed indoor/outdoor midpoint has its own hue; neither endpoint
  // is marked as a success or failure.
  'home': [
    ['#ddd4c5','#b6c4ac','#9cb399','#81a38a','#46765d'],
    ['#7583ac','#9da8ce','#b2b3a5','#89ad9b','#4d8875']
  ],
  'work': [
    ['#cbdce5','#88abc1','#466b91','#edab88'],
    ['#b2a9bf','#788ab5','#69a5a1','#cb986a']
  ]
};
export function plotOptions(tracker) {
  const options = tracker.options || [], palette = categorical[tracker.id];
  if (!palette || options.length !== palette[0].length ||
      !options.every((option, i) => option.color?.toLowerCase() === palette[0][i])) return options;
  return options.map((option, i) => ({...option, color:palette[1][i]}));
}
