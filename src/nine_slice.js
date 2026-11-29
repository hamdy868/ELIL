/** Draw a 3x3 nine-slice image into a destination rectangle. */
export function drawNineSlice(ctx, image, rect, border) {
  if (!image?.complete || image.naturalWidth <= 0 || image.naturalHeight <= 0 || border <= 0) return false;

  const sourceWidths = [border, image.naturalWidth - border * 2, border];
  const sourceHeights = [border, image.naturalHeight - border * 2, border];
  if (sourceWidths[1] <= 0 || sourceHeights[1] <= 0) return false;

  const destinationBorderX = Math.min(border, rect.width / 2);
  const destinationBorderY = Math.min(border, rect.height / 2);
  const destinationWidths = [destinationBorderX, rect.width - destinationBorderX * 2, destinationBorderX];
  const destinationHeights = [destinationBorderY, rect.height - destinationBorderY * 2, destinationBorderY];
  let sourceY = 0;
  let destinationY = rect.y;

  for (let row = 0; row < 3; row += 1) {
    let sourceX = 0;
    let destinationX = rect.x;
    for (let column = 0; column < 3; column += 1) {
      ctx.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidths[column],
        sourceHeights[row],
        destinationX,
        destinationY,
        destinationWidths[column],
        destinationHeights[row]
      );
      sourceX += sourceWidths[column];
      destinationX += destinationWidths[column];
    }
    sourceY += sourceHeights[row];
    destinationY += destinationHeights[row];
  }
  return true;
}
