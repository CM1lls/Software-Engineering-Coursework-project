import FrameImage from "../assets/FrameImage.png";
import "../StyleSheets/Frame.css";

export default function Frame({src, alt}) {
  return (
    <div className="frame">
        <div className="frame-inner">
          <img className="frame-border" src={FrameImage} alt="" />
          {src && <img className="frame-content" src={src} alt={alt} />}
        </div>
    </div>
  );
}
