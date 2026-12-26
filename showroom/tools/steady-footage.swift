import ImageIO
import Foundation
import Vision
import CoreImage
import simd
// stab <dir> <n> <sigma> <maxShift> <margin> <outdir>  -> steadied full frames, tiny uniform margin
let a=CommandLine.arguments; let dir=a[1],n=Int(a[2])!,sig=Double(a[3])!,mx=Double(a[4])!,mar=Double(a[5])!,od=a[6]
try? FileManager.default.createDirectory(atPath:od,withIntermediateDirectories:true)
func load(_ i:Int)->CIImage{ CIImage(contentsOf:URL(fileURLWithPath:String(format:"%@/%03d.jpg",dir,i)),options:[.colorSpace:NSNull()])! }
var dx=[Double](repeating:0,count:n),dy=dx,dt=dx; let lock=NSLock()
DispatchQueue.concurrentPerform(iterations:n-1){ j in autoreleasepool{ let i=j+1
  let q=VNHomographicImageRegistrationRequest(targetedCIImage:load(i+1),options:[:]); try? VNImageRequestHandler(ciImage:load(i),options:[:]).perform([q])
  guard let h=(q.results?.first as? VNImageHomographicAlignmentObservation)?.warpTransform else{return}
  func p(_ x:Float,_ y:Float)->SIMD2<Double>{ let v=h*simd_float3(x,y,1); return SIMD2(Double(v.x/v.z),Double(v.y/v.z)) }
  let c=p(540,960),r=p(840,960); lock.lock(); dx[i]=c.x-540; dy[i]=c.y-960; dt[i]=atan2(r.y-c.y,r.x-c.x); lock.unlock() } }
func med(_ v:[Double])->[Double]{ v.indices.map{ i in let w=v[max(0,i-2)...min(v.count-1,i+2)].sorted(); return abs(v[i]-w[w.count/2])>40 ? w[w.count/2]:v[i] } }
func cum(_ v:[Double])->[Double]{ var s=0.0; return med(v).map{ s+=$0; return s } }
func smooth(_ v:[Double])->[Double]{ let R=Int(sig*3); return v.indices.map{ i in var s=0.0,w=0.0; for k in -R...R{ var j=i+k; var val:Double; if j<0 { j = -j; val=2*v[0]-v[min(j,v.count-1)] } else if j>=v.count { j=2*(v.count-1)-j; val=2*v[v.count-1]-v[max(j,0)] } else { val=v[j] }; let g=exp(-Double(k*k)/(2*sig*sig)); s+=g*val; w+=g }; return s/w } }
let cx=cum(dx),cy=cum(dy),ct=cum(dt); let sx=smooth(cx),sy=smooth(cy),st=smooth(ct)
func soft(_ v:Double,_ m:Double)->Double{ m*tanh(v/m) }
let ctx=CIContext(options:[.workingColorSpace:NSNull(),.outputColorSpace:NSNull()])
var mxs=0.0
DispatchQueue.concurrentPerform(iterations:n){ i in autoreleasepool{
  // frame position in world = c ; want s -> move by (c - s)
  let tx=soft(cx[i]-sx[i],mx),ty=soft(cy[i]-sy[i],mx),r=soft(ct[i]-st[i],0.025); lock.lock(); mxs=max(mxs,abs(cx[i]-sx[i]),abs(cy[i]-sy[i])); lock.unlock()
  let z=1+mar
  let t=CGAffineTransform(translationX:-540,y:-960).concatenating(CGAffineTransform(rotationAngle:r)).concatenating(CGAffineTransform(scaleX:z,y:z)).concatenating(CGAffineTransform(translationX:540+tx,y:960+ty))
  let im=load(i+1).clampedToExtent().transformed(by:t).cropped(to:CGRect(x:0,y:0,width:1080,height:1920))
  try! ctx.writeJPEGRepresentation(of:im,to:URL(fileURLWithPath:String(format:"%@/%03d.jpg",od,i+1)),colorSpace:CGColorSpace(name:CGColorSpace.sRGB)!,options:[kCGImageDestinationLossyCompressionQuality as CIImageRepresentationOption:0.95]) } }
let e=zip(cy,sy).map{$0-$1}; print("max raw shake",mxs,"rms y",sqrt(e.map{$0*$0}.reduce(0,+)/Double(n)))
