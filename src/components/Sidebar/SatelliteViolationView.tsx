import { LandParcel } from '../../data/cgLandRecords';

interface SatelliteViolationViewProps {
    parcel: LandParcel;
}

export function SatelliteViolationView({ parcel }: SatelliteViolationViewProps) {
    return (
        <div className="space-y-4">
            <h3 className="text-lg font-semibold text-cyan-400">Satellite Analysis</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 border border-cyan-500/30">
                <p className="text-gray-300">
                    Satellite violation analysis for parcel {parcel.khasraNo}
                </p>
            </div>
        </div>
    );
}

