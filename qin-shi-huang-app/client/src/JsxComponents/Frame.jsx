import FrameImage from '../assets/FrameImage.png';
import '../StyleSheets/Frame.css';

export default function Frame() {
  return (
    <div className="frame">
      <img
        src={FrameImage}
        alt="Frame to display images"
      />
    </div>
  );
}
