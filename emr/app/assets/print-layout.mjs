// Physical A5 portrait stationery boundaries from the recovered clinic layout:
// NI=13, xL=29; footer starts at max(NI,38), last baseline at pageHeight-8.
// Keep these in millimetres and independent of language or font scaling.
// These restore the recorded margins; they are not a scan of the paper artwork.
export const A5_PRINT_LAYOUT=Object.freeze({left:13,right:29,top:10,bottom:8,footerLeft:38});
export function printBounds(width,height){
  return {left:A5_PRINT_LAYOUT.left,right:width-A5_PRINT_LAYOUT.right,
    top:A5_PRINT_LAYOUT.top,bottom:height-A5_PRINT_LAYOUT.bottom,
    width:width-A5_PRINT_LAYOUT.left-A5_PRINT_LAYOUT.right,footerLeft:A5_PRINT_LAYOUT.footerLeft};
}
